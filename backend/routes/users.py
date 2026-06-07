"""User profile routes."""
from __future__ import annotations
import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File

from models.database import users_db
from models.schemas import UpdateMeRequest
from utils.auth import get_current_user, safe_user
from utils.helpers import save_upload

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me")
async def get_me(me=Depends(get_current_user)):
    return safe_user(me)


@router.patch("/me")
async def update_me(body: UpdateMeRequest, me=Depends(get_current_user)):
    uid = me["id"]
    if body.display_name is not None:
        users_db[uid]["display_name"] = body.display_name.strip()
    if body.bio is not None:
        users_db[uid]["bio"] = body.bio.strip()
    if body.language is not None:
        users_db[uid]["language"] = body.language
    return safe_user(users_db[uid])


@router.post("/me/avatar")
async def upload_avatar(file: UploadFile = File(...), me=Depends(get_current_user)):
    allowed = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Only JPG, PNG, WEBP allowed")
    _, url = await save_upload(file, prefix="avatar_")
    uid = me["id"]
    users_db[uid]["avatar_url"] = url
    return {"avatar_url": url, "user": safe_user(users_db[uid])}


@router.get("")
async def list_users(me=Depends(get_current_user)):
    return [safe_user(u) for uid, u in users_db.items() if uid != me["id"]]


@router.get("/{uid}")
async def get_user(uid: str, me=Depends(get_current_user)):
    user = users_db.get(uid)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return safe_user(user)