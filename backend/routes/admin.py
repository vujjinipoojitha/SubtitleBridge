"""Admin-only routes."""
from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException

from models.database import users_db, rooms_db, messages_db, room_messages, calls_db
from models.schemas import AdminUpdateUserRequest
from utils.auth import require_admin, safe_user
from services.socket_manager import socket_manager

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats")
async def get_stats(admin=Depends(require_admin)):
    online_count = sum(1 for u in users_db.values() if u.get("online"))
    active_calls = sum(1 for c in calls_db.values() if c.get("status") == "active")
    total_msgs = sum(1 for m in messages_db.values() if not m.get("deleted"))
    return {
        "total_users": len(users_db),
        "online_now": online_count,
        "total_rooms": len(rooms_db),
        "total_messages": total_msgs,
        "active_calls": active_calls,
    }


@router.get("/users")
async def list_all_users(admin=Depends(require_admin)):
    return [safe_user(u) for u in users_db.values()]


@router.patch("/users/{uid}")
async def update_user(uid: str, body: AdminUpdateUserRequest, admin=Depends(require_admin)):
    user = users_db.get(uid)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if body.role is not None:
        users_db[uid]["role"] = body.role
    if body.banned is not None:
        users_db[uid]["banned"] = body.banned
        if body.banned:
            # Kick them off if online
            await socket_manager.send(uid, {"type": "account_deleted"})
    if body.display_name is not None:
        users_db[uid]["display_name"] = body.display_name

    return safe_user(users_db[uid])


@router.delete("/users/{uid}")
async def delete_user(uid: str, admin=Depends(require_admin)):
    if uid not in users_db:
        raise HTTPException(status_code=404, detail="User not found")
    await socket_manager.send(uid, {"type": "account_deleted"})
    del users_db[uid]
    return {"ok": True}


@router.get("/rooms")
async def list_all_rooms(admin=Depends(require_admin)):
    return list(rooms_db.values())


@router.get("/rooms/{rid}/messages")
async def get_room_messages(rid: str, admin=Depends(require_admin)):
    if rid not in rooms_db:
        raise HTTPException(status_code=404, detail="Room not found")
    mids = room_messages.get(rid, [])
    return [messages_db[m] for m in mids if m in messages_db]


@router.delete("/rooms/{rid}")
async def delete_room(rid: str, admin=Depends(require_admin)):
    room = rooms_db.get(rid)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    # Notify members
    for uid in room["members"]:
        await socket_manager.send(uid, {"type": "room_deleted", "room_id": rid})

    # Clean up messages
    for mid in room_messages.get(rid, []):
        messages_db.pop(mid, None)
    room_messages.pop(rid, None)
    del rooms_db[rid]
    return {"ok": True}