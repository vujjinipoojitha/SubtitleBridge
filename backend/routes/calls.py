"""Voice/video call signaling routes."""
from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from models.database import users_db, calls_db, new_id, now_iso
from utils.auth import get_current_user, safe_user
from services.socket_manager import socket_manager

router = APIRouter(prefix="/calls", tags=["calls"])


class InitiateCallBody(BaseModel):
    callee_id: str
    call_type: str = "voice"
    room_id: str


@router.post("/initiate")
async def initiate_call(body: InitiateCallBody, me=Depends(get_current_user)):
    callee = users_db.get(body.callee_id)
    if not callee:
        raise HTTPException(status_code=404, detail="Callee not found")
    if body.callee_id == me["id"]:
        raise HTTPException(status_code=400, detail="Cannot call yourself")

    cid = new_id()
    call = {
        "id": cid,
        "caller_id": me["id"],
        "callee_id": body.callee_id,
        "call_type": body.call_type,
        "room_id": body.room_id,
        "status": "ringing",
        "started_at": now_iso(),
        "ended_at": None,
        "duration": None,
    }
    calls_db[cid] = call

    # Notify callee
    await socket_manager.send(body.callee_id, {
        "type": "incoming_call",
        "call": call,
        "caller": safe_user(me),
    })

    return call


@router.post("/{cid}/answer")
async def answer_call(cid: str, me=Depends(get_current_user)):
    call = calls_db.get(cid)
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")
    if call["callee_id"] != me["id"]:
        raise HTTPException(status_code=403, detail="Not the callee")

    calls_db[cid]["status"] = "active"
    calls_db[cid]["started_at"] = now_iso()

    await socket_manager.send(call["caller_id"], {
        "type": "call_answered",
        "call": calls_db[cid],
    })
    return calls_db[cid]


@router.post("/{cid}/end")
async def end_call(cid: str, me=Depends(get_current_user)):
    call = calls_db.get(cid)
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")

    calls_db[cid]["status"] = "ended"
    calls_db[cid]["ended_at"] = now_iso()

    # Calculate duration
    try:
        from datetime import datetime
        start = datetime.fromisoformat(call["started_at"].replace("Z", ""))
        end = datetime.fromisoformat(calls_db[cid]["ended_at"].replace("Z", ""))
        secs = int((end - start).total_seconds())
        mins, s = divmod(secs, 60)
        duration_str = f"{mins}m {s:02d}s"
    except Exception:
        duration_str = "0m 00s"

    calls_db[cid]["duration"] = duration_str

    # Notify both parties
    other_id = call["caller_id"] if me["id"] == call["callee_id"] else call["callee_id"]
    await socket_manager.send(other_id, {
        "type": "call_ended",
        "call": calls_db[cid],
        "duration": duration_str,
    })

    return calls_db[cid]