"""SubtitleBridge — FastAPI main application."""
from __future__ import annotations
import json
import logging
import os

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from models.database import users_db, rooms_db, messages_db, tokens_db
from services.socket_manager import socket_manager
from routes import auth, users, rooms, messages, calls, admin

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="SubtitleBridge API", version="1.0.0")

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Static uploads ────────────────────────────────────────────────────────────
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# ── API routers ───────────────────────────────────────────────────────────────
app.include_router(auth.router,     prefix="/api")
app.include_router(users.router,    prefix="/api")
app.include_router(rooms.router,    prefix="/api")
app.include_router(messages.router, prefix="/api")
app.include_router(calls.router,    prefix="/api")
app.include_router(admin.router,    prefix="/api")


# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {"app": "SubtitleBridge", "version": "1.0.0", "status": "running"}


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "users": len(users_db),
        "rooms": len(rooms_db),
        "messages": len(messages_db),
        "online": sum(1 for u in users_db.values() if u.get("online")),
    }


# ── WebSocket ─────────────────────────────────────────────────────────────────
@app.websocket("/ws/{token}")
async def websocket_endpoint(websocket: WebSocket, token: str):
    uid = await socket_manager.connect(websocket, token)
    if not uid:
        return

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                continue

            msg_type = data.get("type")

            # ── ping/pong ──────────────────────────────────────────────────
            if msg_type == "ping":
                await socket_manager.send(uid, {"type": "pong"})

            # ── typing indicator ───────────────────────────────────────────
            elif msg_type == "typing":
                room_id = data.get("room_id")
                if room_id and room_id in rooms_db:
                    room = rooms_db[room_id]
                    if uid in room["members"]:
                        await socket_manager.broadcast_to_room(
                            room_id,
                            {"type": "typing", "user_id": uid, "room_id": room_id},
                            exclude=uid,
                        )

            # ── read receipt ───────────────────────────────────────────────
            elif msg_type == "read":
                room_id = data.get("room_id")
                if room_id and room_id in rooms_db:
                    await socket_manager.broadcast_to_room(
                        room_id,
                        {"type": "read_receipt", "user_id": uid, "room_id": room_id},
                        exclude=uid,
                    )

            # ── emoji reaction ─────────────────────────────────────────────
            elif msg_type == "reaction":
                message_id = data.get("message_id")
                emoji = data.get("emoji")
                room_id = data.get("room_id")
                if message_id and emoji and message_id in messages_db:
                    msg = messages_db[message_id]
                    reactions = msg.setdefault("reactions", {})
                    if emoji not in reactions:
                        reactions[emoji] = []
                    if uid in reactions[emoji]:
                        reactions[emoji].remove(uid)
                        if not reactions[emoji]:
                            del reactions[emoji]
                    else:
                        reactions[emoji].append(uid)
                    if room_id:
                        await socket_manager.broadcast_to_room(
                            room_id,
                            {
                                "type": "reaction_update",
                                "message_id": message_id,
                                "reactions": reactions,
                            },
                        )

            # ── WebRTC signaling relay ─────────────────────────────────────
            elif msg_type == "webrtc_signal":
                target = data.get("target")
                signal = data.get("signal")
                call_id = data.get("call_id")
                if target and signal:
                    await socket_manager.send(target, {
                        "type": "webrtc_signal",
                        "from": uid,
                        "signal": signal,
                        "call_id": call_id,
                    })

    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.error("WS error for %s: %s", uid, e)
    finally:
        await socket_manager.disconnect(uid)