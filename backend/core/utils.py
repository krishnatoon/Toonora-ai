"""Datetime helpers, transaction ledger writes, trial/quota helpers."""
import uuid
from datetime import datetime, timezone
from typing import Optional

from .config import DAILY_LIMITS
from .db import db


def now_utc():
    return datetime.now(timezone.utc)


def iso(dt):
    return dt.isoformat() if isinstance(dt, datetime) else dt


async def add_transaction(
    user_id: str,
    delta: int,
    ttype: str,
    feature: str,
    gen_id: Optional[str] = None,
    note: str = "",
) -> int:
    user = await db.users.find_one({"id": user_id})
    new_balance = (user or {}).get("credits", 0) + delta
    await db.users.update_one({"id": user_id}, {"$set": {"credits": new_balance}})
    tx = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "delta": delta,
        "type": ttype,
        "feature": feature,
        "generation_id": gen_id,
        "balance_after": new_balance,
        "note": note,
        "created_at": iso(now_utc()),
    }
    await db.transactions.insert_one(tx)
    return new_balance


def trial_active(user) -> bool:
    if not user.get("email_verified"):
        return False
    end = user.get("trial_end")
    if not end:
        return False
    end_dt = datetime.fromisoformat(end) if isinstance(end, str) else end
    return end_dt > now_utc()


async def can_generate(user, cost: int, feature: str) -> Optional[str]:
    if not user.get("email_verified"):
        return "Please verify your email to start generating."
    if user.get("credits", 0) < cost:
        return f"Insufficient credits. This action needs {cost} credits."
    if trial_active(user) and feature in DAILY_LIMITS:
        today = now_utc().date().isoformat()
        count = await db.transactions.count_documents(
            {"user_id": user["id"], "feature": feature, "created_at": {"$gte": today}}
        )
        if count >= DAILY_LIMITS[feature]:
            return f"Daily free limit reached for {feature} ({DAILY_LIMITS[feature]}/day)."
    return None
