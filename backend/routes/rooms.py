"""Room management routes."""
from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException

from models.database import users_db, rooms_db, messages_db, room_messages, new_id, now_iso
from models.schemas import CreateRoomRequest
from utils.auth import get_current_user, safe_user
from services.socket_manager import socket_manager

router = APIRouter(prefix="/rooms", tags=["rooms"])


def _room_view(room: dict, me_id: str) -> dict:
    """Enrich a room dict for the client."""
    r = dict(room)
    # For DMs, compute display name from the other member
    if not r["is_group"] and len(r["members"]) == 2:
        other_id = next((m for m in r["members"] if m != me_id), None)
        if other_id:
            other = users_db.get(other_id, {})
            r["display_name"] = other.get("display_name", "Unknown")
            r["other_user"] = safe_user(other) if other else None
        else:
            r["display_name"] = r.get("name", "DM")
            r["other_user"] = None
    else:
        r["display_name"] = r.get("name", "Group")
        r["other_user"] = None
    return r


@router.post("")
async def create_room(body: CreateRoomRequest, me=Depends(get_current_user)):
    me_id = me["id"]

    # Validate members exist
    for mid in body.members:
        if mid not in users_db:
            raise HTTPException(status_code=404, detail=f"User {mid} not found")

    # Ensure creator is in members
    members = list(set(body.members + [me_id]))
    is_group = body.is_group or len(members) > 2

    # For DMs, check if one already exists
    if not is_group and len(members) == 2:
        other_id = next(m for m in members if m != me_id)
        for rid, r in rooms_db.items():
            if not r["is_group"] and set(r["members"]) == {me_id, other_id}:
                return _room_view(r, me_id)

    rid = new_id()
    name = body.name.strip() if body.name else ""
    if is_group and not name:
        names = [users_db[m]["display_name"] for m in members if m in users_db]
        name = ", ".join(names[:3])

    room = {
        "id": rid,
        "name": name,
        "is_group": is_group,
        "members": members,
        "created_by": me_id,
        "created_at": now_iso(),
        "last_message": now_iso(),
        "pinned": False,
    }
    rooms_db[rid] = room
    room_messages[rid] = []

    # Notify all members via WS
    for uid in members:
        socket_manager.refresh_rooms(uid)
        await socket_manager.send(uid, {"type": "room_created", "room": _room_view(room, uid)})

    return _room_view(room, me_id)


@router.get("")
async def list_rooms(me=Depends(get_current_user)):
    me_id = me["id"]
    my_rooms = [r for r in rooms_db.values() if me_id in r["members"]]
    my_rooms.sort(key=lambda r: r.get("last_message", r["created_at"]), reverse=True)
    return [_room_view(r, me_id) for r in my_rooms]


@router.get("/{rid}/messages")
async def get_messages(rid: str, limit: int = 50, me=Depends(get_current_user)):
    room = rooms_db.get(rid)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    if me["id"] not in room["members"] and me.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not a member")

    mids = room_messages.get(rid, [])
    recent = mids[-limit:]
    msgs = []
    for mid in recent:
        msg = messages_db.get(mid)
        if msg:
            msgs.append(msg)
    return msgs