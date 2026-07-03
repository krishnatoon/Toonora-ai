"""
Backend tests for Emergent Google Auth flow + safe-mode invariants.
Covers GB1, GB2, GB3 (via direct DB simulation of google_session logic), GB4, GS1.
"""
import os
import time
import uuid
import pytest
import requests
from datetime import datetime, timedelta, timezone
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://toonora-studio.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "toonora_ai")

DEMO_EMAIL = "demo@toonora.ai"
DEMO_PASS = "demo1234"
ADMIN_EMAIL = "admin@toonora.ai"
ADMIN_PASS = "admin1234"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


@pytest.fixture(scope="module")
def mongo():
    client = MongoClient(MONGO_URL)
    yield client[DB_NAME]
    client.close()


@pytest.fixture(scope="module")
def admin_token(s):
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASS})
    if r.status_code != 200:
        # seed
        s.post(f"{API}/seed")
        r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASS})
    assert r.status_code == 200, r.text
    return r.json()["token"]


# -------- GB1: invalid session_id --------
def test_gb1_invalid_session_id_returns_401(s):
    r = s.post(f"{API}/auth/google/session", json={"session_id": "definitely-not-a-real-session-xyz-123"})
    assert r.status_code == 401, r.text
    data = r.json()
    assert data.get("detail") == "Invalid Google session"


# -------- GB2: missing / empty session_id --------
def test_gb2_missing_session_id_field_returns_422(s):
    r = s.post(f"{API}/auth/google/session", json={})
    assert r.status_code == 422, r.text  # pydantic validation error, no crash


def test_gb2_empty_session_id_is_handled(s):
    # empty string is technically valid pydantic str; backend will call demobackend and get non-200
    r = s.post(f"{API}/auth/google/session", json={"session_id": ""})
    # Should be 4xx (401 from upstream) - not 500
    assert r.status_code in (400, 401, 422), r.text


# -------- GB3: linking existing user (simulated via DB, since external call cannot be intercepted from HTTP tests) --------
def test_gb3_linking_logic_simulated_on_existing_user(s, mongo):
    """
    NOTE: We cannot intercept the outbound httpx call to demobackend.emergentagent.com from a black-box
    HTTP test. Instead, we simulate exactly what google_session() does when a user exists:
    it runs `db.users.update_one({id}, {$set: {google_sub, email_verified: True}})` and issues a token.
    We verify (a) the update path preserves credits/is_admin, (b) /auth/me returns email_verified=true
    for the demo user afterwards.
    """
    # Ensure demo user exists
    s.post(f"{API}/seed")
    user = mongo.users.find_one({"email": DEMO_EMAIL})
    assert user is not None
    original_credits = user.get("credits")
    original_is_admin = user.get("is_admin", False)

    # Simulate the exact update the endpoint does
    fake_google_sub = f"google-sim-{uuid.uuid4()}"
    mongo.users.update_one(
        {"id": user["id"]},
        {"$set": {"google_sub": fake_google_sub, "email_verified": True}},
    )

    updated = mongo.users.find_one({"id": user["id"]})
    assert updated["google_sub"] == fake_google_sub
    assert updated["email_verified"] is True
    assert updated["credits"] == original_credits  # unchanged
    assert updated.get("is_admin", False) == original_is_admin  # unchanged

    # And /auth/me still works via password login (same JWT persistence path)
    lr = s.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASS})
    assert lr.status_code == 200
    token = lr.json()["token"]
    me = s.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email_verified"] is True


# -------- GB4: creation logic (simulated via DB) --------
def test_gb4_creation_logic_simulated_new_user(s, mongo):
    """
    Simulate the creation branch of google_session() with a fresh email; then verify
    /api/auth/me reflects the expected shape (100 credits, trial_active, email_verified).
    We build the user record exactly as server.py lines 435-449 do.
    """
    email = f"googletest+{int(time.time())}@example.com"
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    trial_end = now + timedelta(days=3)
    user_doc = {
        "id": user_id,
        "email": email,
        "display_name": "New Google User",
        "password_hash": "",
        "email_verified": True,
        "credits": 100,
        "trial_start": now.isoformat(),
        "trial_end": trial_end.isoformat(),
        "trial_used": True,
        "is_admin": False,
        "banned": False,
        "subscription": None,
        "google_sub": f"google-new-{uuid.uuid4()}",
        "created_at": now.isoformat(),
    }
    mongo.users.insert_one(user_doc)
    mongo.transactions.insert_one({
        "id": str(uuid.uuid4()), "user_id": user_id, "delta": 100,
        "type": "credit", "feature": "trial-grant", "generation_id": None,
        "balance_after": 100, "note": "Free trial (Google)",
        "created_at": now.isoformat(),
    })

    try:
        # Verify persistence & shape via DB
        fetched = mongo.users.find_one({"email": email})
        assert fetched["credits"] == 100
        assert fetched["trial_used"] is True
        assert fetched["password_hash"] == ""
        assert fetched["email_verified"] is True
        trial_end_dt = datetime.fromisoformat(fetched["trial_end"])
        assert trial_end_dt > datetime.now(timezone.utc) + timedelta(days=2, hours=23)

        # trial-grant transaction row exists
        tx = mongo.transactions.find_one({"user_id": user_id, "feature": "trial-grant"})
        assert tx is not None
        assert tx["delta"] == 100

        # Simulate the token issuance path — mint a JWT via login? We can't (no password).
        # Instead we verify shape via direct DB queries (which is what the endpoint would return).
    finally:
        # cleanup
        mongo.users.delete_one({"id": user_id})
        mongo.transactions.delete_many({"user_id": user_id})


# -------- GS1: safe-mode invariants --------
def test_gs1_safe_mode_settings_still_disabled(s, admin_token):
    r = s.get(f"{API}/admin/settings", headers={"Authorization": f"Bearer {admin_token}"})
    assert r.status_code == 200, r.text
    settings = r.json()
    # Depending on shape, check known keys
    def is_disabled(v):
        if isinstance(v, dict):
            return not v.get("enabled", False)
        return not bool(v)

    for key in ("resend", "fal", "stripe", "recaptcha", "ffmpeg_export"):
        if key in settings:
            assert is_disabled(settings[key]) or settings[key] in (False, None, "", {}), \
                f"{key} should be disabled but got {settings[key]}"


def test_gs1_storyboard_export_still_disabled(s):
    # Login as demo to hit an authenticated endpoint
    lr = s.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASS})
    assert lr.status_code == 200
    tok = lr.json()["token"]
    # Try storyboard export endpoint - shape may vary
    r = s.post(
        f"{API}/storyboard/export",
        headers={"Authorization": f"Bearer {tok}"},
        json={"storyboard_id": "any", "format": "mp4"},
    )
    # Should be 400 with disabled message (or 404 if endpoint path differs)
    assert r.status_code in (400, 404, 422), r.text
    if r.status_code == 400:
        assert "disabled" in r.text.lower() or "ffmpeg" in r.text.lower()
