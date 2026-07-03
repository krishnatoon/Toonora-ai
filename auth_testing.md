# Emergent Auth Testing Playbook — Toonora AI

## Auth model in use
- Emergent-managed Google Auth (session_id → backend exchange → JWT bearer token).
- JWT is stored in `localStorage.toonora_token` (NOT httpOnly cookies) — consistent with existing email/password auth in this app.
- Backend endpoint: `POST /api/auth/google/session` → validates session_id via `https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data` (header `X-Session-ID`) and returns `{ok:true, token}`.

## Test identities
- Email/password demo:  `demo@toonora.ai / demo1234`
- Email/password admin: `admin@toonora.ai / admin1234`
- Google test account: any real Gmail-signed session_id issued by `auth.emergentagent.com`.

## Backend contract tests
1. `POST /api/auth/google/session` with invalid session_id → **401 "Invalid Google session"**
2. `POST /api/auth/google/session` with valid session_id (returned by Emergent):
   - If user with same email exists → link (`google_sub` set, `email_verified=true`) and return token.
   - If not → create new user with 100 credits + 3-day trial, `trial_used=true`, `password_hash=""`.
3. `GET /api/auth/me` with the returned token → user data including `email_verified:true`.

## Frontend flow tests
1. `/login` → "Continue with Google" click → redirects to `https://auth.emergentagent.com/?redirect=<origin>/auth/google/callback`.
2. `/auth/google/callback#session_id=XYZ` → posts to backend → toast "Signed in with Google" → navigates to `/dashboard`.
3. `/auth/google/callback` with no session_id → toast "Missing session" → navigates to `/login`.
4. Backend 401 on callback → toast → back to `/login` (no crash).
5. Refresh page after Google login → session persists (JWT in localStorage), user stays logged in.
6. Logout clears `toonora_token`, sends user to `/`.

## Account linking test (mocked demobackend)
- The `session-data` endpoint is external. To test the linking logic without a real Google login, intercept `demobackend.emergentagent.com/auth/v1/env/oauth/session-data` and return:
  - Existing user: `{email: "demo@toonora.ai", name: "Demo", id: "google-demo-123"}` → confirms `google_sub` gets stored on existing user; login returns admin=false.
  - New user: `{email: "newgoogle@example.com", name: "New", id: "google-new-456"}` → confirms user record is created with 100 credits, trial_end 3 days out.

## RBAC / Route guards
- `/admin` — non-admin (Google-created user) is redirected to `/dashboard`.
- `/dashboard` — unauthenticated → `/login`.
- `admin@toonora.ai` after login sees Admin nav item.

## Safe-mode invariants (must remain unchanged)
- Resend, fal.ai, Stripe, reCAPTCHA, FFmpeg export → still DISABLED after all tests.
