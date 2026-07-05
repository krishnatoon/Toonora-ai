"""Integration settings CRUD (DB-backed, encrypted keys) and reCAPTCHA."""
import os
from typing import Any, Dict, Optional

from .config import FAL_KEY, FFMPEG_PATH_ENV, RESEND_API_KEY_ENV, RESEND_FROM_ENV, STRIPE_API_KEY_ENV
from .db import db, logger
from .security import decrypt_secret, encrypt_secret

INTEGRATIONS_DEFAULT: Dict[str, Dict[str, Any]] = {
    "resend": {
        "enabled": False, "api_key_enc": "", "from_email": RESEND_FROM_ENV,
        "label": "Resend (Email Delivery)",
    },
    "fal": {
        "enabled": bool(FAL_KEY),
        "api_key_enc": encrypt_secret(FAL_KEY) if FAL_KEY else "",
        "label": "fal.ai (Image/Video Generation)",
    },
    "stripe": {
        "enabled": False, "api_key_enc": "", "publishable_key": "",
        "webhook_secret_enc": "", "label": "Stripe (Payments — Test Mode)", "mode": "test",
    },
    "recaptcha": {
        "enabled": False, "api_key_enc": "", "site_key": "",
        "label": "Google reCAPTCHA v2",
    },
    "ffmpeg_export": {
        "enabled": False, "api_key_enc": "",
        "label": "MP4 Export (ffmpeg)", "ffmpeg_path": FFMPEG_PATH_ENV,
    },
}

_ENV_KEY_MAP = {
    "resend": RESEND_API_KEY_ENV,
    "fal": FAL_KEY,
    "stripe": STRIPE_API_KEY_ENV,
}


async def get_integration(name: str) -> Dict[str, Any]:
    doc = await db.integrations.find_one({"name": name}, {"_id": 0})
    if doc:
        return doc
    default = INTEGRATIONS_DEFAULT.get(name, {}).copy()
    default["name"] = name
    await db.integrations.insert_one(default.copy())
    return default


async def integration_key(name: str) -> str:
    """Decrypted API key: DB first, env fallback."""
    integ = await get_integration(name)
    if integ.get("api_key_enc"):
        k = decrypt_secret(integ["api_key_enc"])
        if k:
            return k
    return _ENV_KEY_MAP.get(name, "")


async def is_integration_enabled(name: str) -> bool:
    integ = await get_integration(name)
    return bool(integ.get("enabled")) and bool(await integration_key(name) or name in ("stripe", "ffmpeg_export"))


async def env_key_available(name: str) -> bool:
    return bool(_ENV_KEY_MAP.get(name, ""))


async def verify_captcha(token: Optional[str], remote_ip: Optional[str] = None) -> bool:
    integ = await get_integration("recaptcha")
    if not integ.get("enabled"):
        return True
    secret = await integration_key("recaptcha")
    if not secret:
        logger.warning("reCAPTCHA enabled but no secret configured; allowing")
        return True
    if not token:
        return False
    try:
        import httpx
        async with httpx.AsyncClient(timeout=10) as hc:
            r = await hc.post(
                "https://www.google.com/recaptcha/api/siteverify",
                data={"secret": secret, "response": token, "remoteip": remote_ip or ""},
            )
            data = r.json()
            return bool(data.get("success"))
    except Exception:
        logger.exception("captcha verify error")
        return False
