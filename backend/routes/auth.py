"""Authentication routes."""
from __future__ import annotations
from fastapi import APIRouter, HTTPException, Header, status
from passlib.context import CryptContext

from models.database import users_db, tokens_db, new_id, now_iso, pick_color
from models.schemas import RegisterRequest, LoginRequest
from utils.auth import generate_token, safe_user

router = APIRouter(prefix="/auth", tags=["auth"])
pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")


@router.post("/register")
async def register(body: RegisterRequest):
    # Check username uniqueness
    for u in users_db.values():
        if u["username"] == body.username:
            raise HTTPException(status_code=409, detail="Username already taken")

    uid = new_id()
    idx = len(users_db)
    users_db[uid] = {
        "id": uid,
        "username": body.username,
        "display_name": body.display_name,
        "password_hash": pwd.hash(body.password),
        "role": "user",
        "avatar_color": pick_color(idx),
        "avatar_url": None,
        "bio": "",
        "language": body.language,
        "online": False,
        "banned": False,
        "created_at": now_iso(),
    }

    token = generate_token()
    tokens_db[token] = uid
    return {"token": token, "user": safe_user(users_db[uid])}


@router.post("/login")
async def login(body: LoginRequest):
    user = next((u for u in users_db.values() if u["username"] == body.username.strip().lower()), None)
    if not user or not pwd.verify(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if user.get("banned"):
        raise HTTPException(status_code=403, detail="Account banned")

    token = generate_token()
    tokens_db[token] = user["id"]
    return {"token": token, "user": safe_user(user)}


@router.post("/logout")
async def logout(authorization: str = Header(...)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
        uid = tokens_db.pop(token, None)
        if uid and uid in users_db:
            users_db[uid]["online"] = False
    return {"ok": True}