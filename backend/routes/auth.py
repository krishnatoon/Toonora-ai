"""Auth routes: signup, verify, login, forgot, reset, google session, me, root."""
import random
import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request

from core.ai import is_mock_mode
from core.db import db, logger
from core.deps import get_current_user
from core.email import reset_email_html, send_email, verify_email_html
from core.integrations import verify_captcha
from core.models import ForgotIn, GoogleSessionIn, LoginIn, ResetIn, SignupIn, VerifyIn
from core.security import hash_pw, make_token, verify_pw
from core.utils import iso, now_utc

router = APIRouter()


@router.get("/")
async def root():
    return {"app": "Toonora AI", "tagline": "Turn ideas into animated worlds.", "mock_mode": is_mock_mode()}


@router.post("/auth/signup")
async def signup(body: SignupIn, request: Request):
    remote_ip = request.client.host if request.client else None
    if not await verify_captcha(body.captcha_token, remote_ip):
        raise HTTPException(status_code=400, detail="Captcha verification failed. Please retry.")
    if await db.users.find_one({"email": body.email.lower()}):
        raise HTTPException(status_code=400, detail="Email already registered")
    code = f"{random.randint(100000, 999999)}"
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id, "email": body.email.lower(), "display_name": body.display_name,
        "password_hash": hash_pw(body.password), "email_verified": False, "verification_code": code,
        "credits": 0, "trial_start": None, "trial_end": None, "trial_used": False,
        "is_admin": False, "banned": False, "subscription": None, "google_sub": None,
        "created_at": iso(now_utc()),
    }
    await db.users.insert_one(user)
    await send_email(body.email, "Verify your Toonora AI email", verify_email_html(code, body.display_name))
    logger.info(f"[SIGNUP] verification code for {body.email}: {code}")
    return {"ok": True, "message": "Signup successful. Check your email.", "dev_code": code}


@router.post("/auth/verify")
async def verify(body: VerifyIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.get("email_verified"):
        return {"ok": True, "message": "Already verified"}
    if user.get("verification_code") != body.code:
        raise HTTPException(status_code=400, detail="Invalid code")
    trial_start = now_utc()
    trial_end = trial_start + timedelta(days=3)
    updates = {"email_verified": True, "verification_code": None}
    if not user.get("trial_used"):
        updates.update({
            "trial_start": iso(trial_start), "trial_end": iso(trial_end),
            "trial_used": True, "credits": 100,
        })
    await db.users.update_one({"id": user["id"]}, {"$set": updates})
    if not user.get("trial_used"):
        await db.transactions.insert_one({
            "id": str(uuid.uuid4()), "user_id": user["id"], "delta": 100,
            "type": "credit", "feature": "trial-grant", "generation_id": None,
            "balance_after": 100, "note": "Free trial", "created_at": iso(now_utc()),
        })
    token = make_token(user["id"], user.get("is_admin", False))
    return {"ok": True, "token": token}


@router.post("/auth/login")
async def login(body: LoginIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_pw(body.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if user.get("banned"):
        raise HTTPException(status_code=403, detail="Account banned")
    token = make_token(user["id"], user.get("is_admin", False))
    return {"ok": True, "token": token, "email_verified": user.get("email_verified", False)}


@router.post("/auth/forgot")
async def forgot(body: ForgotIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user:
        return {"ok": True}
    code = f"{random.randint(100000, 999999)}"
    await db.users.update_one({"id": user["id"]}, {"$set": {"reset_code": code}})
    await send_email(body.email, "Reset your Toonora AI password", reset_email_html(code))
    logger.info(f"[RESET] code for {body.email}: {code}")
    return {"ok": True, "dev_code": code}


@router.post("/auth/reset")
async def reset(body: ResetIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or user.get("reset_code") != body.code:
        raise HTTPException(status_code=400, detail="Invalid code")
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"password_hash": hash_pw(body.new_password), "reset_code": None}},
    )
    return {"ok": True}


@router.post("/auth/google/session")
async def google_session(body: GoogleSessionIn):
    """Emergent-managed Google Auth exchange."""
    import httpx
    async with httpx.AsyncClient(timeout=10.0) as hc:
        r = await hc.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": body.session_id},
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid Google session")
        data = r.json()
    email = data["email"].lower()
    google_sub = data.get("id") or data.get("sub") or email
    display = data.get("name", email.split("@")[0])
    user = await db.users.find_one({"email": email})
    if not user:
        user_id = str(uuid.uuid4())
        trial_start = now_utc()
        trial_end = trial_start + timedelta(days=3)
        user = {
            "id": user_id, "email": email, "display_name": display,
            "password_hash": "", "email_verified": True,
            "credits": 100, "trial_start": iso(trial_start), "trial_end": iso(trial_end),
            "trial_used": True, "is_admin": False, "banned": False, "subscription": None,
            "google_sub": google_sub, "created_at": iso(now_utc()),
        }
        await db.users.insert_one(user)
        await db.transactions.insert_one({
            "id": str(uuid.uuid4()), "user_id": user_id, "delta": 100,
            "type": "credit", "feature": "trial-grant", "generation_id": None,
            "balance_after": 100, "note": "Free trial (Google)", "created_at": iso(now_utc()),
        })
    else:
        await db.users.update_one(
            {"id": user["id"]},
            {"$set": {"google_sub": google_sub, "email_verified": True}},
        )
    token = make_token(user["id"], user.get("is_admin", False))
    return {"ok": True, "token": token}


@router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    from datetime import datetime
    trial_end_dt = None
    if user.get("trial_end"):
        trial_end_dt = (
            datetime.fromisoformat(user["trial_end"])
            if isinstance(user["trial_end"], str)
            else user["trial_end"]
        )
    trial_active_now = trial_end_dt is not None and trial_end_dt > now_utc()
    return {
        "id": user["id"], "email": user["email"], "display_name": user["display_name"],
        "email_verified": user.get("email_verified", False),
        "credits": user.get("credits", 0),
        "trial_start": user.get("trial_start"), "trial_end": user.get("trial_end"),
        "trial_active": trial_active_now,
        "subscription": user.get("subscription"),
        "is_admin": user.get("is_admin", False),
    }
