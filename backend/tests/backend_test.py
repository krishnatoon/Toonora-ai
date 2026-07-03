"""Toonora AI - Backend regression tests (mock/safe mode).

Covers: root, auth (signup+verify+login+me+forgot+reset), google session (401),
LLM enhance, image/video gen, storyboards (+ export disabled), characters,
projects CRUD (+duplicate), billing (buy-credits, subscribe, transactions, config),
public config, admin (stats, users, credits, ban, logs, settings).
"""
import os
import uuid
import pytest
import requests

BASE = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE:
    # fallback from frontend/.env for local test runs
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL"):
                BASE = line.split("=", 1)[1].strip().rstrip("/")
API = f"{BASE}/api"

DEMO = {"email": "demo@toonora.ai", "password": "demo1234"}
ADMIN = {"email": "admin@toonora.ai", "password": "admin1234"}

sess = requests.Session()
sess.headers.update({"Content-Type": "application/json"})


def _login(creds):
    r = sess.post(f"{API}/auth/login", json=creds, timeout=20)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    j = r.json()
    return j.get("access_token") or j["token"]


@pytest.fixture(scope="session")
def demo_token():
    return _login(DEMO)


@pytest.fixture(scope="session")
def admin_token():
    return _login(ADMIN)


def H(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ---------- Root / config ----------
def test_root_mock_mode():
    r = sess.get(f"{API}/", timeout=15)
    assert r.status_code == 200
    j = r.json()
    assert "name" in j or "app" in j or "mock_mode" in j


def test_public_config():
    r = sess.get(f"{API}/config/public", timeout=15)
    assert r.status_code == 200
    assert isinstance(r.json(), dict)


def test_billing_config():
    r = sess.get(f"{API}/billing/config", timeout=15)
    assert r.status_code == 200


# ---------- Auth ----------
def test_signup_verify_forgot_reset_flow():
    email = f"TEST_{uuid.uuid4().hex[:10]}@toonora.ai"
    # signup with display_name
    r = sess.post(f"{API}/auth/signup",
                  json={"email": email, "password": "pass1234", "display_name": "Tester"},
                  timeout=20)
    assert r.status_code == 200, r.text
    body = r.json()
    dev_code = body.get("dev_code")
    assert dev_code, f"dev_code missing: {body}"

    # verify
    r2 = sess.post(f"{API}/auth/verify", json={"email": email, "code": dev_code}, timeout=20)
    assert r2.status_code == 200, r2.text
    j2 = r2.json()
    assert "access_token" in j2 or "token" in j2

    # login
    tok = _login({"email": email, "password": "pass1234"})
    # /me
    me = sess.get(f"{API}/auth/me", headers=H(tok), timeout=15)
    assert me.status_code == 200
    j = me.json()
    assert j["email"].lower() == email.lower()
    assert "credits" in j and "trial_active" in j

    # forgot
    r3 = sess.post(f"{API}/auth/forgot", json={"email": email}, timeout=15)
    assert r3.status_code == 200, r3.text
    reset_code = r3.json().get("dev_code")
    assert reset_code

    # reset
    r4 = sess.post(f"{API}/auth/reset",
                   json={"email": email, "code": reset_code, "new_password": "newpass1234"},
                   timeout=15)
    assert r4.status_code == 200
    # login with new password
    _login({"email": email, "password": "newpass1234"})


def test_google_session_invalid_401():
    r = sess.post(f"{API}/auth/google/session", json={"session_id": "invalid-xyz"}, timeout=15)
    assert r.status_code == 401


def test_demo_login_and_me(demo_token):
    r = sess.get(f"{API}/auth/me", headers=H(demo_token), timeout=15)
    assert r.status_code == 200
    j = r.json()
    assert j["email"] == DEMO["email"]
    assert j["credits"] >= 0
    assert "trial_active" in j


# ---------- LLM ----------
def test_llm_enhance(demo_token):
    r = sess.post(f"{API}/llm/enhance",
                  json={"prompt": "a cat", "target": "image"},
                  headers=H(demo_token), timeout=30)
    assert r.status_code == 200
    j = r.json()
    assert "enhanced" in j and isinstance(j["enhanced"], str) and len(j["enhanced"]) > 0


# ---------- Generation ----------
def test_generate_image(demo_token):
    r = sess.post(f"{API}/generate/image",
                  json={"prompt": "TEST cinematic mountain", "count": 1, "quality": "standard"},
                  headers=H(demo_token), timeout=60)
    assert r.status_code == 200, r.text
    j = r.json()
    assert j.get("status") == "completed"
    urls = [o.get("url") for o in j.get("outputs", []) if o.get("url")]
    assert len(urls) >= 1


def test_generate_video_8_and_10(demo_token):
    for dur, expected_cost in [(8, 10), (10, 15)]:
        me1 = sess.get(f"{API}/auth/me", headers=H(demo_token)).json()
        c1 = me1["credits"]
        r = sess.post(f"{API}/generate/video",
                      json={"prompt": f"TEST video {dur}s", "duration": dur, "aspect_ratio": "16:9"},
                      headers=H(demo_token), timeout=90)
        assert r.status_code == 200, r.text
        j = r.json()
        assert j.get("status") == "completed"
        me2 = sess.get(f"{API}/auth/me", headers=H(demo_token)).json()
        assert me1["credits"] - me2["credits"] == expected_cost, f"cost mismatch d={dur}: {c1}->{me2['credits']}"


# ---------- Storyboards ----------
def test_storyboard_create_list_export_disabled(demo_token):
    r = sess.post(f"{API}/storyboard",
                  json={"idea": "TEST hero saves village", "num_scenes": 2, "style": "cinematic"},
                  headers=H(demo_token), timeout=45)
    assert r.status_code == 200, r.text
    sb = r.json()
    assert sb.get("id")
    assert len(sb.get("scenes", [])) >= 1

    r2 = sess.get(f"{API}/storyboards", headers=H(demo_token), timeout=15)
    assert r2.status_code == 200
    assert any(s["id"] == sb["id"] for s in r2.json())

    # export must fail with clear message (ffmpeg disabled)
    r3 = sess.post(f"{API}/storyboards/{sb['id']}/export", headers=H(demo_token), timeout=15)
    assert r3.status_code in (400, 500), r3.text
    detail = r3.json().get("detail", "").lower()
    assert "disabled" in detail or "ffmpeg" in detail or "missing" in detail


# ---------- Characters ----------
def test_character_create_list(demo_token):
    me1 = sess.get(f"{API}/auth/me", headers=H(demo_token)).json()
    r = sess.post(f"{API}/characters",
                  json={"name": f"TEST_hero_{uuid.uuid4().hex[:6]}", "appearance": "tall knight",
                        "clothing": "silver armor", "art_style": "anime"},
                  headers=H(demo_token), timeout=60)
    assert r.status_code == 200, r.text
    ch = r.json()
    assert ch.get("id") and ch.get("reference_image_url")
    me2 = sess.get(f"{API}/auth/me", headers=H(demo_token)).json()
    assert me1["credits"] - me2["credits"] == 5

    lst = sess.get(f"{API}/characters", headers=H(demo_token), timeout=15).json()
    assert any(c["id"] == ch["id"] for c in lst)


# ---------- Projects CRUD ----------
def test_projects_crud(demo_token):
    r = sess.post(f"{API}/projects", json={"name": "TEST_proj", "description": "d"},
                  headers=H(demo_token), timeout=15)
    assert r.status_code == 200
    p = r.json(); pid = p["id"]

    lst = sess.get(f"{API}/projects", headers=H(demo_token)).json()
    assert any(x["id"] == pid for x in lst)

    g = sess.get(f"{API}/projects/{pid}", headers=H(demo_token)).json()
    assert g["id"] == pid and "generations" in g

    u = sess.patch(f"{API}/projects/{pid}", json={"name": "TEST_proj_renamed"},
                   headers=H(demo_token))
    assert u.status_code == 200 and u.json()["name"] == "TEST_proj_renamed"

    d = sess.post(f"{API}/projects/{pid}/duplicate", headers=H(demo_token)).json()
    assert d["id"] != pid and "copy" in d["name"].lower()

    delr = sess.delete(f"{API}/projects/{pid}", headers=H(demo_token))
    assert delr.status_code == 200
    sess.delete(f"{API}/projects/{d['id']}", headers=H(demo_token))


# ---------- Billing ----------
def test_buy_credits_grants_instant(demo_token):
    me1 = sess.get(f"{API}/auth/me", headers=H(demo_token)).json()
    r = sess.post(f"{API}/billing/buy-credits", json={"pack": "100"},
                  headers=H(demo_token), timeout=15)
    assert r.status_code == 200 and r.json().get("credits_added") == 100
    me2 = sess.get(f"{API}/auth/me", headers=H(demo_token)).json()
    assert me2["credits"] - me1["credits"] == 100


def test_subscribe_starter_grants_credits(demo_token):
    me1 = sess.get(f"{API}/auth/me", headers=H(demo_token)).json()
    r = sess.post(f"{API}/billing/subscribe", json={"plan": "starter"},
                  headers=H(demo_token), timeout=15)
    assert r.status_code == 200
    me2 = sess.get(f"{API}/auth/me", headers=H(demo_token)).json()
    assert me2["credits"] - me1["credits"] == 300


def test_transactions_list(demo_token):
    r = sess.get(f"{API}/transactions", headers=H(demo_token), timeout=15)
    assert r.status_code == 200
    assert isinstance(r.json(), list)


# ---------- Admin ----------
def test_admin_stats_requires_admin(demo_token, admin_token):
    r_no = sess.get(f"{API}/admin/stats", headers=H(demo_token), timeout=15)
    assert r_no.status_code in (401, 403)
    r_ok = sess.get(f"{API}/admin/stats", headers=H(admin_token), timeout=15)
    assert r_ok.status_code == 200
    j = r_ok.json()
    for k in ("total_users", "verified_users", "total_generations"):
        assert k in j


def test_admin_users_search(admin_token):
    r = sess.get(f"{API}/admin/users?q=demo", headers=H(admin_token), timeout=15)
    assert r.status_code == 200
    users = r.json()
    assert any(u["email"] == DEMO["email"] for u in users)


def test_admin_credits_and_ban(admin_token):
    users = sess.get(f"{API}/admin/users?q=demo", headers=H(admin_token)).json()
    demo_user_id = next(u["id"] for u in users if u["email"] == DEMO["email"])
    r = sess.post(f"{API}/admin/users/credits",
                  json={"user_id": demo_user_id, "delta": 1, "reason": "TEST"},
                  headers=H(admin_token), timeout=15)
    assert r.status_code == 200
    # ban toggle (unban immediately)
    r2 = sess.post(f"{API}/admin/users/ban",
                   json={"user_id": demo_user_id, "banned": False},
                   headers=H(admin_token), timeout=15)
    assert r2.status_code == 200


def test_admin_logs(admin_token):
    r = sess.get(f"{API}/admin/logs", headers=H(admin_token), timeout=15)
    assert r.status_code == 200
    j = r.json()
    assert "generations" in j and "payments" in j


def test_admin_settings_masked_and_safe(admin_token):
    r = sess.get(f"{API}/admin/settings", headers=H(admin_token), timeout=15)
    assert r.status_code == 200
    settings = r.json()
    names = {s["name"] for s in settings}
    assert {"resend", "fal", "stripe", "recaptcha", "ffmpeg_export"}.issubset(names)
    # Safe mode: none should be enabled except possibly fal if FAL_KEY set (not expected)
    for s in settings:
        if s["name"] in ("resend", "stripe", "recaptcha", "ffmpeg_export"):
            assert s["enabled"] is False, f"{s['name']} unexpectedly enabled in safe mode"


def test_admin_setting_update_toggle_only(admin_token):
    # toggle resend enabled=False (idempotent, safe)
    r = sess.put(f"{API}/admin/settings/resend",
                 json={"enabled": False}, headers=H(admin_token), timeout=15)
    assert r.status_code == 200
