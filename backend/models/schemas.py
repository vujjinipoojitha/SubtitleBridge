"""Pydantic v2 request/response schemas."""
from __future__ import annotations
from typing import Any, Optional
from pydantic import BaseModel, field_validator


# ── Auth ──────────────────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    username: str
    display_name: str
    password: str
    language: str = "en"

    @field_validator("username")
    @classmethod
    def username_clean(cls, v: str) -> str:
        v = v.strip().lower()
        if len(v) < 3:
            raise ValueError("Username must be at least 3 characters")
        return v

    @field_validator("password")
    @classmethod
    def password_len(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v


class LoginRequest(BaseModel):
    username: str
    password: str


# ── User ──────────────────────────────────────────────────────────────────────
class UpdateMeRequest(BaseModel):
    display_name: Optional[str] = None
    bio: Optional[str] = None
    language: Optional[str] = None


# ── Room ──────────────────────────────────────────────────────────────────────
class CreateRoomRequest(BaseModel):
    name: str = ""
    members: list[str]
    is_group: bool = False


# ── Message ───────────────────────────────────────────────────────────────────
class SendMessageRequest(BaseModel):
    room_id: str
    content: str
    msg_type: str = "text"


# ── Call ──────────────────────────────────────────────────────────────────────
class InitiateCallRequest(BaseModel):
    callee_id: str
    call_type: str = "voice"
    room_id: str


# ── Admin ─────────────────────────────────────────────────────────────────────
class AdminUpdateUserRequest(BaseModel):
    role: Optional[str] = None
    banned: Optional[bool] = None
    display_name: Optional[str] = None