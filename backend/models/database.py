"""
In-memory database for SubtitleBridge.
All data lives in Python dicts — no external DB required.
"""
import uuid
from datetime import datetime
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ── Main stores ──────────────────────────────────────────────────────────────
users_db: dict[str, dict] = {}          # uid  → user dict
tokens_db: dict[str, str] = {}          # token → uid
rooms_db: dict[str, dict] = {}          # rid  → room dict
messages_db: dict[str, dict] = {}       # mid  → message dict
calls_db: dict[str, dict] = {}          # cid  → call dict
room_messages: dict[str, list] = {}     # rid  → [mid, ...]


# ── Helpers ───────────────────────────────────────────────────────────────────
def new_id() -> str:
    return str(uuid.uuid4())


def now_iso() -> str:
    return datetime.utcnow().isoformat() + "Z"


AVATAR_COLORS = [
    "#e09052", "#60a5fa", "#34d399", "#a78bfa",
    "#f87171", "#fbbf24", "#38bdf8", "#fb923c",
]


def pick_color(index: int) -> str:
    return AVATAR_COLORS[index % len(AVATAR_COLORS)]


# ── Seed demo users ───────────────────────────────────────────────────────────
def _seed_user(username, display_name, password, language, role, bio, idx):
    uid = new_id()
    users_db[uid] = {
        "id": uid,
        "username": username,
        "display_name": display_name,
        "password_hash": pwd_context.hash(password),
        "role": role,
        "avatar_color": pick_color(idx),
        "avatar_url": None,
        "bio": bio,
        "language": language,
        "online": False,
        "banned": False,
        "created_at": now_iso(),
    }
    return uid


_admin_id = _seed_user(
    "admin", "Admin", "admin123", "en", "admin",
    "Platform administrator for SubtitleBridge.", 0
)
_alice_id = _seed_user(
    "alice", "Alice Chen", "password123", "en", "user",
    "Hello! I'm Alice, an English speaker from San Francisco.", 1
)
_bob_id = _seed_user(
    "bob", "Bob Sharma", "password123", "ne", "user",
    "नमस्ते! म नेपालीमा कुरा गर्छु। Hi, I speak Nepali!", 2
)
_tenzin_id = _seed_user(
    "tenzin", "Tenzin Dorje", "password123", "bo", "user",
    "བོད་སྐད་ལ་བཤད་མཁན། Tibetan speaker from Lhasa.", 3
)


# ── Seed a welcome room ───────────────────────────────────────────────────────
def _seed_room():
    rid = new_id()
    all_ids = [_admin_id, _alice_id, _bob_id, _tenzin_id]
    rooms_db[rid] = {
        "id": rid,
        "name": "Welcome to SubtitleBridge 🌏",
        "is_group": True,
        "members": all_ids,
        "created_by": _admin_id,
        "created_at": now_iso(),
        "last_message": now_iso(),
        "pinned": False,
    }
    room_messages[rid] = []

    def add_sys(content):
        mid = new_id()
        msg = {
            "id": mid,
            "room_id": rid,
            "sender_id": _admin_id,
            "sender_name": "Admin",
            "sender_color": pick_color(0),
            "content": content,
            "type": "system",
            "meta": {},
            "created_at": now_iso(),
            "deleted": False,
            "reactions": {},
            "translations": {},
        }
        messages_db[mid] = msg
        room_messages[rid].append(mid)

    add_sys("Welcome to SubtitleBridge! 🎉 This platform connects people across language barriers with real-time translated subtitles.")
    add_sys("Try sending a message — others will see it translated into their own language automatically.")
    add_sys("Use the call button to start a voice or video call with real-time captions.")


_seed_room()


# ── DM between alice and bob ──────────────────────────────────────────────────
def _seed_dm():
    rid = new_id()
    rooms_db[rid] = {
        "id": rid,
        "name": "",
        "is_group": False,
        "members": [_alice_id, _bob_id],
        "created_by": _alice_id,
        "created_at": now_iso(),
        "last_message": now_iso(),
        "pinned": False,
    }
    room_messages[rid] = []

    mid = new_id()
    messages_db[mid] = {
        "id": mid,
        "room_id": rid,
        "sender_id": _alice_id,
        "sender_name": "Alice Chen",
        "sender_color": pick_color(1),
        "content": "Hi Bob! Welcome to SubtitleBridge. I can see your messages in English even though you write in Nepali!",
        "type": "text",
        "meta": {},
        "created_at": now_iso(),
        "deleted": False,
        "reactions": {},
        "translations": {
            "ne": "(नेपाली अनुवाद: नमस्ते बब! SubtitleBridge मा स्वागत छ।)",
            "bo": "(བོད་སྐད། SubtitleBridge ལ་བྱོན་པར་དགའ་བསུ་ཞུ།)",
        },
    }
    room_messages[rid].append(mid)

    mid2 = new_id()
    messages_db[mid2] = {
        "id": mid2,
        "room_id": rid,
        "sender_id": _bob_id,
        "sender_name": "Bob Sharma",
        "sender_color": pick_color(2),
        "content": "नमस्ते Alice! हो, यो प्लेटफर्म अद्भुत छ। म नेपालीमा लेख्छु र तपाईंले अंग्रेजीमा देख्नुहुन्छ!",
        "type": "text",
        "meta": {},
        "created_at": now_iso(),
        "deleted": False,
        "reactions": {"👍": [_alice_id]},
        "translations": {
            "en": "(English translation: Hello Alice! Yes, this platform is amazing. I write in Nepali and you see it in English!)",
            "bo": "(བོད་སྐད། Alice ལགས། ལགས་རེད། མི་སྣ་འདི་ལྟ་བུ་ཤིན་ཏུ་ཡག་པོ་འདུག)",
        },
    }
    room_messages[rid].append(mid2)


_seed_dm()