"""Miscellaneous helpers."""
from __future__ import annotations
import os
import uuid
import aiofiles
from datetime import datetime

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")


def now_iso() -> str:
    return datetime.utcnow().isoformat() + "Z"


def new_id() -> str:
    return str(uuid.uuid4())


MOCK_TRANSLATIONS: dict[tuple, str] = {
    ("en", "ne"): "नेपाली अनुवाद",
    ("en", "bo"): "བོད་སྐད།",
    ("en", "zh"): "中文翻译",
    ("en", "hi"): "हिंदी अनुवाद",
    ("en", "es"): "Traducción al español",
    ("en", "fr"): "Traduction française",
    ("en", "de"): "Deutsche Übersetzung",
    ("en", "ar"): "الترجمة العربية",
    ("en", "ja"): "日本語翻訳",
    ("ne", "en"): "English translation",
    ("ne", "bo"): "བོད་སྐད།",
    ("bo", "en"): "English translation",
    ("bo", "ne"): "नेपाली अनुवाद",
    ("zh", "en"): "English translation",
    ("hi", "en"): "English translation",
    ("es", "en"): "English translation",
    ("fr", "en"): "English translation",
    ("de", "en"): "English translation",
    ("ar", "en"): "English translation",
    ("ja", "en"): "English translation",
}

LANGUAGE_NAMES = {
    "en": "English", "ne": "Nepali", "bo": "Tibetan",
    "zh": "Chinese", "hi": "Hindi", "es": "Spanish",
    "fr": "French", "de": "German", "ar": "Arabic", "ja": "Japanese",
}


def mock_translate(content: str, from_lang: str, to_lang: str) -> str:
    """Return a mock translated string."""
    if from_lang == to_lang:
        return content
    key = (from_lang, to_lang)
    label = MOCK_TRANSLATIONS.get(key, "Translation")
    short = content[:60] + ("…" if len(content) > 60 else "")
    return f"({label}: {short})"


def build_translations(content: str, sender_lang: str) -> dict:
    """Pre-build translations for all supported languages."""
    langs = list(LANGUAGE_NAMES.keys())
    result = {}
    for lang in langs:
        if lang != sender_lang:
            result[lang] = mock_translate(content, sender_lang, lang)
    return result


async def save_upload(file, prefix: str = "") -> tuple[str, str]:
    """Save an uploaded file, return (filename, url_path)."""
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(file.filename)[1].lower() if file.filename else ".bin"
    fname = f"{prefix}{new_id()}{ext}"
    fpath = os.path.join(UPLOAD_DIR, fname)
    async with aiofiles.open(fpath, "wb") as f:
        content = await file.read()
        await f.write(content)
    return fname, f"/uploads/{fname}"