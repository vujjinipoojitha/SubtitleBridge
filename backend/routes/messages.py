"""Message send / delete routes."""
from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form

from models.database import users_db, rooms_db, messages_db, room_messages, new_id, now_iso
from models.schemas import SendMessageRequest
from utils.auth import get_current_user
from utils.helpers import save_upload, build_translations
from services.socket_manager import socket_manager

router = APIRouter(prefix="/messages", tags=["messages"])


def _make_message(room_id: str, sender: dict, content: str, msg_type: str, meta: dict = None) -> dict:
    mid = new_id()
    msg = {
        "id": mid,
        "room_id": room_id,
        "sender_id": sender["id"],
        "sender_name": sender["display_name"],
        "sender_color": sender["avatar_color"],
        "content": content,
        "type": msg_type,
        "meta": meta or {},
        "created_at": now_iso(),
        "deleted": False,
        "reactions": {},
        "translations": build_translations(content, sender.get("language", "en")),
    }
    messages_db[mid] = msg
    room_messages.setdefault(room_id, []).append(mid)
    return msg


@router.post("")
async def send_message(body: SendMessageRequest, me=Depends(get_current_user)):
    room = rooms_db.get(body.room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    if me["id"] not in room["members"]:
        raise HTTPException(status_code=403, detail="Not a member")

    msg = _make_message(body.room_id, me, body.content, body.msg_type)

    # Update room last_message timestamp
    rooms_db[body.room_id]["last_message"] = msg["created_at"]

    # Broadcast to all room members
    await socket_manager.broadcast_to_room(body.room_id, {"type": "new_message", "message": msg})

    # Admin monitor broadcast
    await socket_manager.broadcast_admin_monitor(msg, room, me)

    return msg


@router.post("/upload")
async def upload_message(
    room_id: str = Form(...),
    file: UploadFile = File(...),
    me=Depends(get_current_user),
):
    room = rooms_db.get(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    if me["id"] not in room["members"]:
        raise HTTPException(status_code=403, detail="Not a member")

    ct = file.content_type or ""
    if ct.startswith("image/"):
        msg_type = "image"
    elif ct.startswith("video/"):
        msg_type = "video"
    elif ct.startswith("audio/"):
        msg_type = "audio"
    else:
        raise HTTPException(status_code=400, detail="Unsupported file type")

    fname, url = await save_upload(file, prefix=f"{msg_type}_")
    meta = {"url": url, "filename": fname, "content_type": ct}
    content = url

    msg = _make_message(room_id, me, content, msg_type, meta)
    rooms_db[room_id]["last_message"] = msg["created_at"]

    await socket_manager.broadcast_to_room(room_id, {"type": "new_message", "message": msg})
    await socket_manager.broadcast_admin_monitor(msg, room, me)

    return msg


@router.delete("/{mid}")
async def delete_message(mid: str, me=Depends(get_current_user)):
    msg = messages_db.get(mid)
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")

    # Only sender or admin can delete
    if msg["sender_id"] != me["id"] and me.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Cannot delete this message")

    messages_db[mid]["deleted"] = True
    messages_db[mid]["content"] = "This message was deleted."

    room_id = msg["room_id"]
    await socket_manager.broadcast_to_room(
        room_id, {"type": "message_deleted", "message_id": mid}
    )
    return {"ok": True}