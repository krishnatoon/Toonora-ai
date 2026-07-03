# Toonora AI - Product Requirements Document

## Problem Statement (original)
Build "Toonora AI" — a full-stack, premium, dark creative-studio web app for AI image + video generation with projects, storyboard, characters, credits & subscription, admin dashboard, email/Google auth, 3-day free trial with 100 credits, anti-abuse limits, and pluggable AI providers (fal.ai).

## Architecture
- **Backend**: FastAPI + MongoDB (motor) + JWT auth (email/password) + Emergent Google Auth + Claude Sonnet 4.5 (via emergentintegrations) + fal.ai provider abstraction with mock mode + Stripe test key wired but payments stubbed for instant grant
- **Frontend**: React 19 + React Router 7 + Tailwind + Shadcn UI + Sonner toasts + Framer Motion
- **Design**: Deep obsidian dark theme with Cinnabar Red (#FA5252) + Studio Gold (#FBBF24) accents, Cabinet Grotesk display font, Manrope body, film-grain overlay

## User Personas
1. **Solo creator** — trial user, storyboards short animated shorts
2. **Filmmaker / illustrator** — Creator plan, storyboards & animates
3. **Studio team** — Studio plan, projects, character library
4. **Admin** — manages users, credits, plans, logs

## Core Requirements (static)
- 15 pages (Landing, Login, Signup, Verify, Forgot, Dashboard, CreateImage, AnimateImage, CreateVideo, Storyboard, Characters, Projects, Credits, Settings, Admin)
- Email verification gated generation
- Trial: 3 days, 100 credits, daily fair-use limits (t2i:10/day, storyboard:3/day, enhance:20/day)
- Credit costs: t2i free, i2i 2, i2v/t2v 10 (8s) / 15 (10s), character 5
- Subscription plans: Starter $12/300, Creator $29/1000, Studio $79/3000
- Credit packs: 100/500/1500
- Admin: stats, user search, credit adjustment, ban, logs

## Implemented (Feb 2026)
### Backend (`/app/backend/server.py`)
- JWT auth: signup, verify, login, forgot, reset, /auth/me
- Emergent Google Auth: `/api/auth/google/session`
- Image generation with mock fal.ai + refund on failure
- Video generation (8/10s) with mock fal.ai
- Storyboard generation via Claude Sonnet 4.5 with fallback
- Character creation (5 credits)
- Projects CRUD + duplicate + get with generations
- Transactions ledger
- Buy credits & subscribe (mock Stripe grant)
- Admin: stats, users search, credit adjust, ban, logs
- Auto-seed on startup: demo@toonora.ai / admin@toonora.ai + 3 sample projects

### Frontend
- Landing with hero, features grid, pricing, footer
- Auth pages (Login, Signup, Verify, Forgot) with Emergent Google button
- Google OAuth callback page parsing `#session_id`
- Dashboard with sidebar nav + top bar (credit balance, trial countdown, profile menu)
- Create Image page with style chips, ratio/count/quality selectors, prompt enhancer, results gallery
- Animate Image page (source URL + motion prompt + camera + intensity)
- Create Video page (t2v with style, camera, duration, ratio)
- Storyboard with drag-and-drop scene cards + timeline + export placeholder
- Character Library with dialog form
- Projects grid + list toggle, search, duplicate, delete
- Credits page: subscription plans, packs, full transaction history
- Settings page
- Admin dashboard with tabs (users, gen logs, payment logs)
- Auth guard + admin guard

## Testing (Feb 2026)
- Backend: 100% pass (20/20 endpoints)
- Frontend: 100% pass (all major flows)
- Fixed: `with_max_tokens` removed from LlmChat chain — prompt enhancement now returns rich cinematic prompts via Claude Sonnet 4.5

## Backlog (P1)
- Real Stripe Checkout integration (currently instant grant on button click)
- File upload for source images (currently URL paste)
- Real fal.ai integration when FAL_KEY is added (structure already in place)
- CAPTCHA on signup
- Device fingerprinting for trial abuse prevention
- Storyboard project export (mp4 stitching)
- Character insertion into prompts

## Update — Feb 2026 (Admin Help Page)
- Added `/admin/help` — comprehensive step-by-step setup guide for every integration
- Sections: Resend, fal.ai, reCAPTCHA, Stripe Test Mode, Stripe Webhook, Stripe LIVE Mode (with strong warnings), MP4 Export
- Each section has numbered steps with external links to dashboards (Resend, fal.ai, Google reCAPTCHA, Stripe)
- Sidebar link "Setup Guide" under Admin section
- Cross-linked from `/admin/settings` header

- **reCAPTCHA middleware** on `/auth/signup` — verifies token with Google when integration enabled + secret configured; bypassed safely when disabled
- **Frontend captcha widget** renders on Signup only when admin has enabled reCAPTCHA and provided site_key
- **Stripe Checkout Session** — `/api/billing/checkout` creates a real Stripe session (subscription or one-time payment) when Stripe is enabled + a real API key (not sk_test_emergent placeholder) is configured; otherwise falls back to mock instant-grant with `mock:true` flag
- **Stripe webhook** — `/api/billing/webhook` verifies signature (when webhook_secret configured) and grants credits on `checkout.session.completed`
- **MP4 Export** — `/api/storyboards/{id}/export` uses ffmpeg concat demuxer to stitch scene clips; disabled by default with clear error message; validates that all scenes have video_url; `/api/storyboards/{id}/download` streams the final MP4
- **AdminSettings extended** — new fields per integration: reCAPTCHA `site_key`, Stripe `publishable_key`/`webhook_secret`/`mode` (test/live). All secrets encrypted at rest, masked previews only
- **Public config endpoint** `/api/config/public` — non-sensitive flags for the frontend (which integrations are live, mock mode, publishable keys)

- Added **Resend email delivery** structure with dev fallback (logs to console when disabled/no key)
- Verification + password reset emails now go through `send_email()` helper (HTML templates included)
- Added `.env` placeholders: `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RECAPTCHA_SECRET`, `FFMPEG_PATH`, `SETTINGS_ENCRYPTION_KEY`
- Added **integration_settings MongoDB collection** with encrypted API keys (Fernet symmetric encryption derived from `SETTINGS_ENCRYPTION_KEY`)
- Added `/admin/settings` UI: 5 integration cards (Resend, fal.ai, Stripe, reCAPTCHA, MP4 export) with enable/disable toggles, encrypted key save, masked previews, test-connection buttons, clear-key action
- Security: full keys never leave the server after save; only masked previews returned (first 4 + last 4 chars); env vars serve as read-only fallback


## Backlog (P2)
- Rate limiting middleware (currently only daily count limits)
- Content-safety moderation before generation
- Team collaboration on projects
- Password strength meter

## Regression — Feb 2026 (iteration_2)
- Full regression pass in safe/mock mode: **21/21 backend + 12/12 frontend flows PASS**
- Safe-mode invariants verified: resend/fal/stripe/recaptcha/ffmpeg_export all DISABLED
- Storyboard export correctly returns "MP4 export is disabled" (400)
- Invalid Google session returns 401 as expected
- New pytest suite added: `/app/backend/tests/backend_test.py`
- No bugs found → no fixes required in this session

## Code-review notes (deferred, not blocking)
- `server.py` (~1155 lines) → split into `auth`, `generation`, `admin`, `billing`, `storyboards` modules when refactor is prioritised
- `/api/llm/enhance` silent echo fallback → add server log when Claude call fails so it's visible in mock mode
- Storyboard MP4 export runs in-process (subprocess + httpx) → move to background worker before enabling in production
