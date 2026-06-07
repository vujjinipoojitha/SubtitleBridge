"""WebSocket connection manager — handles all real-time messaging."""
from __future__ import annotations
import asyncio
import json
import logging
from fastapi import WebSocket
from models.database import users_db, tokens_db, rooms_db

logger = logging.getLogger(__name__)


class SocketManager:
    def __init__(self):
        # uid → WebSocket
        self._connections: dict[str, WebSocket] = {}
        # uid → set of room_ids they're in
        self._rooms: dict[str, set] = {}

    # ── Connection lifecycle ──────────────────────────────────────────────────
    async def connect(self, websocket: WebSocket, token: str) -> str | None:
        uid = tokens_db.get(token)
        if not uid or uid not in users_db:
            await websocket.close(code=4001)
            return None
        user = users_db[uid]
        if user.get("banned"):
            await websocket.close(code=4003)
            return None
        await websocket.accept()
        self._connections[uid] = websocket
        # Track which rooms this user belongs to
        self._rooms[uid] = {
            rid for rid, r in rooms_db.items() if uid in r["members"]
        }
        users_db[uid]["online"] = True
        await self.broadcast_presence(uid, True)
        logger.info("WS connected: %s", users_db[uid]["username"])
        return uid

    async def disconnect(self, uid: str):
        self._connections.pop(uid, None)
        self._rooms.pop(uid, None)
        if uid in users_db:
            users_db[uid]["online"] = False
            await self.broadcast_presence(uid, False)
            logger.info("WS disconnected: %s", users_db[uid].get("username"))

    # ── Send helpers ─────────────────────────────────────────────────────────
    async def send(self, uid: str, data: dict):
        ws = self._connections.get(uid)
        if ws:
            try:
                await ws.send_text(json.dumps(data))
            except Exception:
                await self.disconnect(uid)

    async def broadcast_to_room(self, room_id: str, data: dict, exclude: str | None = None):
        room = rooms_db.get(room_id)
        if not room:
            return
        tasks = []
        for uid in room["members"]:
            if uid == exclude:
                continue
            ws = self._connections.get(uid)
            if ws:
                tasks.append(self.send(uid, data))
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)

    async def broadcast_to_all(self, data: dict, exclude: str | None = None):
        tasks = []
        for uid, ws in list(self._connections.items()):
            if uid == exclude:
                continue
            tasks.append(self.send(uid, data))
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)

    async def broadcast_presence(self, uid: str, online: bool):
        await self.broadcast_to_all({"type": "presence", "user_id": uid, "online": online})

    # ── Admin monitor ────────────────────────────────────────────────────────
    async def broadcast_admin_monitor(self, message: dict, room: dict, sender: dict):
        from utils.auth import safe_user
        data = {
            "type": "admin_monitor",
            "message": message,
            "room": room,
            "sender": safe_user(sender),
        }
        # Send only to admins
        for uid, ws in list(self._connections.items()):
            user = users_db.get(uid)
            if user and user.get("role") == "admin":
                await self.send(uid, data)

    # ── Refresh room membership ──────────────────────────────────────────────
    def refresh_rooms(self, uid: str):
        self._rooms[uid] = {
            rid for rid, r in rooms_db.items() if uid in r["members"]
        }

    def is_online(self, uid: str) -> bool:
        return uid in self._connections


socket_manager = SocketManager()