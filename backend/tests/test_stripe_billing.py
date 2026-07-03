"""Stripe TEST MODE billing tests for Toonora AI.

Covers SB1-SB13 from the review request. Uses the public backend URL and
demo/admin credentials seeded on startup. Does NOT charge any real card.
"""
import os
import re
import uuid
import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://toonora-studio.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

DEMO = {"email": "demo@toonora.ai", "password": "demo1234"}
ADMIN = {"email": "admin@toonora.ai", "password": "admin1234"}

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "toonora_ai")


@pytest.fixture(scope="session")
def mongo():
    client = MongoClient(MONGO_URL)
    return client[DB_NAME]


def _login(creds):
    r = requests.post(f"{API}/auth/login", json=creds, timeout=15)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="session")
def demo_token():
    return _login(DEMO)


@pytest.fixture(scope="session")
def admin_token():
    return _login(ADMIN)


@pytest.fixture(scope="session")
def demo_headers(demo_token):
    return {"Authorization": f"Bearer {demo_token}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


def _ensure_stripe_enabled(admin_headers):
    """Make sure Stripe is enabled in test mode before running tests."""
    r = requests.put(
        f"{API}/admin/settings/stripe",
        headers=admin_headers,
        json={"enabled": True, "mode": "test", "api_key": "sk_test_emergent"},
        timeout=15,
    )
    assert r.status_code == 200, f"could not enable stripe: {r.status_code} {r.text}"


@pytest.fixture(scope="session", autouse=True)
def ensure_stripe_on(admin_headers):
    _ensure_stripe_enabled(admin_headers)
    yield
    # Restore enabled at end (in case a test toggled it off)
    _ensure_stripe_enabled(admin_headers)


# ---------- SB1: real Stripe checkout for pack-100 ----------
@pytest.fixture(scope="session")
def pack100_session(demo_headers):
    r = requests.post(
        f"{API}/billing/checkout",
        headers=demo_headers,
        json={"kind": "pack", "identifier": "100", "origin_url": BASE_URL},
        timeout=30,
    )
    assert r.status_code == 200, f"checkout failed: {r.status_code} {r.text}"
    data = r.json()
    return data


def test_sb1_checkout_pack_returns_stripe_url(pack100_session):
    d = pack100_session
    assert d.get("checkout_url", "").startswith("https://checkout.stripe.com/"), d
    assert d.get("session_id", "").startswith("cs_test_"), d
    assert "mock" not in d, "mock field must be absent when Stripe is enabled"


# ---------- SB2: payment_transactions row exists ----------
def test_sb2_payment_transaction_row(pack100_session, mongo):
    sid = pack100_session["session_id"]
    tx = mongo.payment_transactions.find_one({"session_id": sid})
    assert tx is not None, "payment_transactions row missing"
    assert tx["status"] == "initiated"
    assert tx["payment_status"] == "unpaid"
    assert tx["granted"] is False
    assert tx["kind"] == "pack"
    assert tx["identifier"] == "100"
    assert tx["credits"] == 100


# ---------- SB3: status endpoint returns expected shape ----------
def test_sb3_checkout_status_open_unpaid(pack100_session, demo_headers):
    sid = pack100_session["session_id"]
    r = requests.get(f"{API}/billing/checkout/status/{sid}", headers=demo_headers, timeout=20)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["status"] == "open"
    assert d["payment_status"] == "unpaid"
    assert d["amount_total"] == 999
    assert d["currency"] == "usd"
    assert d["credits"] == 100
    assert d["granted"] is False


# ---------- SB4: subscription starter ----------
def test_sb4_checkout_subscription_starter(demo_headers):
    r = requests.post(
        f"{API}/billing/checkout",
        headers=demo_headers,
        json={"kind": "subscription", "identifier": "starter", "origin_url": BASE_URL},
        timeout=30,
    )
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["checkout_url"].startswith("https://checkout.stripe.com/")
    assert d["session_id"].startswith("cs_test_")
    # confirm amount via status
    s = requests.get(f"{API}/billing/checkout/status/{d['session_id']}", headers=demo_headers, timeout=20).json()
    assert s["amount_total"] == 1200
    assert s["currency"] == "usd"


# ---------- SB5: unknown pack ----------
def test_sb5_unknown_pack_returns_400(demo_headers):
    r = requests.post(
        f"{API}/billing/checkout",
        headers=demo_headers,
        json={"kind": "pack", "identifier": "notarealpack", "origin_url": BASE_URL},
        timeout=15,
    )
    assert r.status_code == 400
    assert "unknown pack" in r.text.lower()


# ---------- SB6: no auth = 401 ----------
def test_sb6_checkout_requires_auth():
    r = requests.post(
        f"{API}/billing/checkout",
        json={"kind": "pack", "identifier": "100", "origin_url": BASE_URL},
        timeout=15,
    )
    assert r.status_code in (401, 403), r.status_code


# ---------- SB7: amount cannot be manipulated ----------
def test_sb7_amount_not_manipulable(demo_headers):
    r = requests.post(
        f"{API}/billing/checkout",
        headers=demo_headers,
        json={"kind": "pack", "identifier": "100", "origin_url": BASE_URL, "amount": 1},
        timeout=30,
    )
    assert r.status_code == 200, r.text
    sid = r.json()["session_id"]
    s = requests.get(f"{API}/billing/checkout/status/{sid}", headers=demo_headers, timeout=20).json()
    assert s["amount_total"] == 999, f"server accepted a client-injected amount override: {s}"


# ---------- SB8: cross-user isolation ----------
def test_sb8_other_users_session_returns_404(pack100_session, admin_headers):
    sid = pack100_session["session_id"]
    r = requests.get(f"{API}/billing/checkout/status/{sid}", headers=admin_headers, timeout=15)
    assert r.status_code == 404, r.text


# ---------- SB9: webhook signature validation ----------
def test_sb9_webhook_bad_signature():
    r = requests.post(
        f"{API}/webhook/stripe",
        data=b'{"test":true}',
        headers={"Stripe-Signature": "t=1,v1=bogus", "Content-Type": "application/json"},
        timeout=15,
    )
    assert r.status_code == 400, f"expected 400 for bad sig, got {r.status_code} {r.text}"


def test_sb9_webhook_no_signature():
    r = requests.post(
        f"{API}/webhook/stripe",
        data=b'{"test":true}',
        headers={"Content-Type": "application/json"},
        timeout=15,
    )
    assert r.status_code == 400, f"expected 400 for missing sig, got {r.status_code}"


# ---------- SB10: idempotency via DB simulation ----------
def test_sb10_idempotency_grant_once(demo_headers, mongo):
    """Create a fresh session, mark tx paid in DB, call status twice, verify grant happens once."""
    r = requests.post(
        f"{API}/billing/checkout",
        headers=demo_headers,
        json={"kind": "pack", "identifier": "100", "origin_url": BASE_URL},
        timeout=30,
    )
    assert r.status_code == 200
    sid = r.json()["session_id"]

    # Get current user's initial credits
    me1 = requests.get(f"{API}/me", headers=demo_headers, timeout=10).json()
    initial_credits = me1.get("credits", 0)

    # Simulate paid state directly in DB and mark granted=True (fake it's already granted)
    mongo.payment_transactions.update_one(
        {"session_id": sid},
        {"$set": {"payment_status": "paid", "granted": True, "status": "complete"}},
    )

    # Hit status endpoint TWICE. Since granted=True, no credits should be added.
    # Note: status endpoint will call real Stripe. Since real session is unpaid, Stripe returns unpaid,
    # but our updated code overwrites payment_status. The tx.get("granted") guard should still prevent duplicate.
    # For a cleaner idempotency signal, we count payments rows before/after.
    before = mongo.payments.count_documents({"stripe_session_id": sid})

    for _ in range(2):
        requests.get(f"{API}/billing/checkout/status/{sid}", headers=demo_headers, timeout=20)

    after = mongo.payments.count_documents({"stripe_session_id": sid})
    assert after == before, f"payments row duplicated (idempotency broken): before={before} after={after}"

    me2 = requests.get(f"{API}/me", headers=demo_headers, timeout=10).json()
    assert me2.get("credits", 0) == initial_credits, "credits changed despite granted=True guard"


# ---------- SB11: admin settings shows stripe enabled/test, others disabled ----------
def test_sb11_admin_settings_integrations(admin_headers):
    r = requests.get(f"{API}/admin/settings", headers=admin_headers, timeout=15)
    assert r.status_code == 200, r.text
    d = r.json()
    assert isinstance(d, list), f"expected list, got {type(d)}"
    by_name = {i["name"]: i for i in d}
    stripe_i = by_name.get("stripe")
    assert stripe_i is not None
    assert stripe_i["enabled"] is True
    assert stripe_i["mode"] == "test"
    masked = stripe_i.get("masked_key") or ""
    assert masked and "sk_test_emergent" not in masked and ("\u2022" in masked or "*" in masked or "..." in masked), f"api key not masked: {masked}"
    for name in ["resend", "fal", "recaptcha", "ffmpeg_export"]:
        ig = by_name.get(name)
        assert ig is not None, f"{name} missing"
        assert ig["enabled"] is False, f"{name} must be disabled"


# ---------- SB12: MP4 export still disabled ----------
def test_sb12_storyboard_export_disabled(demo_headers, mongo):
    # find any storyboard for demo user, else create fake id
    demo_user = mongo.users.find_one({"email": DEMO["email"]})
    sb = mongo.storyboards.find_one({"user_id": demo_user["id"]}) if demo_user else None
    sb_id = sb["id"] if sb else "nonexistent-id"
    r = requests.post(f"{API}/storyboards/{sb_id}/export", headers=demo_headers, timeout=15)
    # Either 400 (disabled) or 404 (no storyboard). Prefer the disabled message.
    assert r.status_code in (400, 404)
    if r.status_code == 400:
        assert "disabled" in r.text.lower()


# ---------- SB13: fallback mock when stripe disabled ----------
def test_sb13_fallback_mock_when_disabled(admin_headers, demo_headers):
    # Disable stripe
    r = requests.put(
        f"{API}/admin/settings/stripe",
        headers=admin_headers,
        json={"enabled": False, "mode": "test", "api_key": "sk_test_emergent"},
        timeout=15,
    )
    assert r.status_code == 200
    try:
        r = requests.post(
            f"{API}/billing/checkout",
            headers=demo_headers,
            json={"kind": "pack", "identifier": "100", "origin_url": BASE_URL},
            timeout=30,
        )
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("mock") is True, f"expected mock:true when stripe disabled, got {d}"
        assert d.get("credits_added") == 100
    finally:
        # Re-enable stripe
        requests.put(
            f"{API}/admin/settings/stripe",
            headers=admin_headers,
            json={"enabled": True, "mode": "test", "api_key": "sk_test_emergent"},
            timeout=15,
        )
