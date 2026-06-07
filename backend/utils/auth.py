"""Auth utilities — UUID tokens stored in-memory."""
from __future__ import annotations
import uuid
from fastapi import Header, HTTPException, status
from models.database import tokens_db, users_db


def generate_token() -> str:
    return str(uuid.uuid4())


def get_current_user(authorization: str = Header(...)):
    """FastAPI dependency — extract Bearer token and return user dict."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing token")
    token = authorization.split(" ", 1)[1]
    uid = tokens_db.get(token)
    if not uid:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    user = users_db.get(uid)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    if user.get("banned"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account banned")
    return user


def require_admin(authorization: str = Header(...)):
    """FastAPI dependency — must be admin role."""
    user = get_current_user(authorization)
    if user.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin only")
    return user


def safe_user(u: dict) -> dict:
    """Strip password_hash before returning to client."""
    return {k: v for k, v in u.items() if k != "password_hash"}