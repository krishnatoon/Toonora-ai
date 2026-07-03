import { Link } from "react-router-dom";
import { ExternalLink, Mail, Zap, CreditCard, Shield, Video, AlertTriangle, ArrowRight } from "lucide-react";

function Section({ icon: Icon, title, children, testid }) {
  return (
    <div data-testid={testid} className="p-6 rounded-xl border border-white/10 bg-[#121214]">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-lg bg-[#FA5252]/10 border border-[#FA5252]/20 grid place-items-center text-[#FA5252]"><Icon size={16} /></div>
        <h2 className="font-display text-xl font-semibold">{title}</h2>
      </div>
      <div className="space-y-3 text-sm text-zinc-300 leading-relaxed">{children}</div>
    </div>
  );
}
function Step({ n, children }) {
  return <div className="flex gap-3"><div className="flex-shrink-0 w-6 h-6 rounded-full bg-[#FBBF24]/10 border border-[#FBBF24]/30 text-[#FBBF24] font-mono text-xs grid place-items-center">{n}</div><div className="flex-1 pt-0.5">{children}</div></div>;
}
function Ext({ href, children }) {
  return <a href={href} target="_blank" rel="noreferrer" className="text-[#FA5252] hover:underline inline-flex items-center gap-1">{children} <ExternalLink size={11} /></a>;
}
function Code({ children }) { return <code className="text-xs bg-[#0A0A0B] border border-white/10 rounded px-1.5 py-0.5 font-mono text-zinc-300">{children}</code>; }

function Check({ children, tid }) {
  return (
    <label data-testid={tid} className="flex items-start gap-3 py-2 cursor-pointer group">
      <input type="checkbox" className="mt-0.5 w-4 h-4 rounded border-white/20 bg-[#0A0A0B] accent-[#FA5252] cursor-pointer" />
      <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">{children}</span>
    </label>
  );
}
function ChecklistGroup({ title, children, tid }) {
  return (
    <div data-testid={tid} className="mt-4 first:mt-0">
      <div className="font-display text-sm font-semibold text-white uppercase tracking-[0.15em] mb-2 border-b border-white/10 pb-2">{title}</div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

export default function AdminHelp() {
  return (
    <div className="max-w-4xl mx-auto space-y-6" data-testid="admin-help-page">
      <div>
        <h1 className="font-display text-3xl font-bold">Setup Guide</h1>
        <p className="text-zinc-500 text-sm mt-1">
          Step-by-step instructions for configuring each integration. All integrations are OFF by default —
          saving a key never activates real operation. Configure in <Link to="/admin/settings" className="text-[#FA5252] hover:underline">Admin → Integrations</Link>.
        </p>
      </div>

      <div className="p-4 rounded-lg border border-[#FBBF24]/20 bg-[#FBBF24]/5 text-[#FBBF24] text-sm flex gap-2">
        <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
        <div><b>Golden rule:</b> Save keys → Test connection → Toggle On → Confirm warning. Never enable Stripe LIVE mode until you have a real domain, verified webhook, and completed a full test-mode dry run.</div>
      </div>

      <Section icon={Mail} title="Resend · Email Delivery" testid="help-resend">
        <Step n="1"><Ext href="https://resend.com/signup">Create a Resend account</Ext> and log in.</Step>
        <Step n="2"><Ext href="https://resend.com/domains">Add and verify your domain</Ext>. Add the DNS records (SPF, DKIM). Wait for "Verified" status. For quick testing you can skip this and use <Code>onboarding@resend.dev</Code>.</Step>
        <Step n="3"><Ext href="https://resend.com/api-keys">Create an API key</Ext> with Full Access. Copy the value starting with <Code>re_...</Code>.</Step>
        <Step n="4">In <Link to="/admin/settings" className="text-[#FA5252] hover:underline">Admin → Integrations</Link>: paste the key in the Resend "API key" field and set "From email" to your verified sender. Click <b>Save (stays disabled)</b>.</Step>
        <Step n="5">Click <b>Test connection</b> — Resend will send a test email to your admin address. Check inbox.</Step>
        <Step n="6">Only after the test passes: toggle <b>On</b> and confirm the activation warning. Verification and password-reset emails now flow through Resend.</Step>
      </Section>

      <Section icon={Zap} title="fal.ai · Image & Video Generation" testid="help-fal">
        <Step n="1"><Ext href="https://fal.ai/dashboard/keys">Sign up at fal.ai</Ext> and add billing.</Step>
        <Step n="2">Create an API key from the dashboard. Copy the value.</Step>
        <Step n="3">Admin → Integrations → fal.ai → paste key → Save.</Step>
        <Step n="4">Click Test connection to verify the key is present (no spend).</Step>
        <Step n="5">Toggle On → confirm. All image/video generations will now call fal.ai and consume real credits per request. Mock URLs stop being returned.</Step>
        <div className="text-xs text-zinc-500 mt-2">Provider model IDs are hard-coded in <Code>server.py</Code> (fal-ai/flux/dev for images, fal-ai/veo3/fast for video). Edit there to change models.</div>
      </Section>

      <Section icon={Shield} title="Google reCAPTCHA v2 · Signup Protection" testid="help-recaptcha">
        <Step n="1"><Ext href="https://www.google.com/recaptcha/admin/create">Register a new site</Ext>. Choose reCAPTCHA v2 → "I'm not a robot" Checkbox.</Step>
        <Step n="2">Add your production domain(s). For local testing include <Code>localhost</Code>.</Step>
        <Step n="3">Copy both the <b>Site key</b> (public) and <b>Secret key</b> (server-side).</Step>
        <Step n="4">Admin → Integrations → reCAPTCHA → paste the Secret in "API key", the Site key in "Site key" → Save.</Step>
        <Step n="5">Toggle On → confirm. The signup form auto-loads the reCAPTCHA widget and rejects signups without a valid captcha_token.</Step>
        <div className="text-xs text-zinc-500 mt-2">Warning: a wrong secret will block ALL new signups. Always test with a fresh browser after enabling.</div>
      </Section>

      <Section icon={CreditCard} title="Stripe · Test Mode Setup (start here)" testid="help-stripe-test">
        <Step n="1"><Ext href="https://dashboard.stripe.com/register">Create a Stripe account</Ext>.</Step>
        <Step n="2">Ensure the top-right toggle is set to <b>Test mode</b>.</Step>
        <Step n="3"><Ext href="https://dashboard.stripe.com/test/apikeys">Go to Developers → API keys</Ext>. Copy the <b>Publishable key</b> (<Code>pk_test_...</Code>) and the <b>Secret key</b> (<Code>sk_test_...</Code>).</Step>
        <Step n="4">Admin → Integrations → Stripe → paste sk_test in "API key", pk_test in "Publishable key", set Mode to <b>Test</b> → Save.</Step>
        <Step n="5">Toggle On → confirm. Checkout button on the Credits page now redirects to real Stripe Checkout (test mode). Use test card <Code>4242 4242 4242 4242</Code>, any future expiry, any CVC.</Step>
      </Section>

      <Section icon={CreditCard} title="Stripe · Webhook Setup" testid="help-stripe-webhook">
        <Step n="1">On <Ext href="https://dashboard.stripe.com/test/webhooks">Developers → Webhooks</Ext> click "Add endpoint".</Step>
        <Step n="2">Endpoint URL: <Code>{typeof window !== 'undefined' ? window.location.origin : ''}/api/billing/webhook</Code></Step>
        <Step n="3">Select event: <Code>checkout.session.completed</Code>. Save.</Step>
        <Step n="4">Click the new endpoint → reveal the "Signing secret" (starts with <Code>whsec_...</Code>). Copy it.</Step>
        <Step n="5">Admin → Integrations → Stripe → paste in "Webhook signing secret" → Save. The webhook is now signature-verified. Credits are granted only after Stripe confirms the payment.</Step>
        <div className="text-xs text-zinc-500 mt-2">Without a webhook secret configured, incoming events would be trusted unsigned (dev-only). Never skip this in production.</div>
      </Section>

      <Section icon={AlertTriangle} title="Stripe · Live Mode (production only)" testid="help-stripe-live">
        <div className="p-3 rounded-lg bg-[#FA5252]/10 border border-[#FA5252]/30 text-[#FA5252] text-xs mb-3">Only proceed after a full end-to-end test-mode run: signup → checkout → webhook received → credits granted → subscription/pack appears in transaction history.</div>
        <Step n="1">Complete Stripe's <Ext href="https://dashboard.stripe.com/account/onboarding">account activation</Ext> (business info, bank details).</Step>
        <Step n="2">Switch the top-right toggle to <b>Live</b>. Copy fresh <Code>pk_live_...</Code> and <Code>sk_live_...</Code>.</Step>
        <Step n="3">Add a Live-mode webhook endpoint (same URL, same event as test-mode). Copy the new <Code>whsec_...</Code>.</Step>
        <Step n="4">Admin → Integrations → Stripe → replace all three fields with live values → set Mode to <b>Live</b> → Save.</Step>
        <Step n="5">Toggle Off then On → confirm the warning. The badge turns red "LIVE MODE" as a visual reminder.</Step>
        <div className="text-xs text-zinc-500 mt-2">Real cards will be charged. Refunds must be issued from the Stripe dashboard.</div>
      </Section>

      <Section icon={Video} title="MP4 Export · ffmpeg Scene Stitching" testid="help-ffmpeg">
        <Step n="1">Ensure real scene video clips exist. This requires fal.ai to be enabled and generations to have completed for every scene of the storyboard.</Step>
        <Step n="2">Verify ffmpeg is installed on the server: <Code>ffmpeg -version</Code>. Default path is <Code>/usr/bin/ffmpeg</Code>.</Step>
        <Step n="3">Admin → Integrations → MP4 Export → toggle On → confirm.</Step>
        <Step n="4">On any storyboard where every scene has been animated: click <b>Export Project (MP4)</b>. The server downloads all clips, runs <Code>ffmpeg concat</Code>, and streams the stitched file back for download.</Step>
        <div className="text-xs text-zinc-500 mt-2">Refuses to export if any scene is missing <Code>video_url</Code>. Returns a clear error naming the missing count.</div>
      </Section>

      <div className="p-4 rounded-lg border border-white/10 bg-[#121214] text-sm text-zinc-400 flex items-center justify-between">
        <span>Ready to configure? Head to Integrations.</span>
        <Link to="/admin/settings" className="text-[#FA5252] hover:underline inline-flex items-center gap-1 font-medium" data-testid="help-cta">Go to settings <ArrowRight size={14} /></Link>
      </div>

      <Section icon={Rocket} title="Pre-Launch Checklist — before Stripe LIVE Mode" testid="help-launch-checklist">
        <div className="p-3 rounded-lg bg-[#FA5252]/10 border border-[#FA5252]/30 text-[#FA5252] text-xs mb-4">
          Do NOT switch Stripe to Live Mode until every item below is checked off in production with real users test-driving the flow. Track your progress by ticking each box.
        </div>

        <ChecklistGroup title="1. Authentication & Email" tid="launch-auth">
          <Check tid="chk-email-signup">Signed up a fresh test user with a real email address (not @toonora.ai)</Check>
          <Check tid="chk-email-received">Received the verification email in the inbox (from your verified Resend sender)</Check>
          <Check tid="chk-email-code-works">Entered the code and confirmed the 3-day trial started with 100 credits granted</Check>
          <Check tid="chk-forgot">Triggered "Forgot password" — received reset email and successfully reset</Check>
          <Check tid="chk-google">Signed in via Google → confirmed session persists and profile menu shows correct email</Check>
          <Check tid="chk-guard">Verified that visiting /dashboard while logged out redirects to /login</Check>
        </ChecklistGroup>

        <ChecklistGroup title="2. CAPTCHA Enforcement" tid="launch-captcha">
          <Check tid="chk-captcha-widget">reCAPTCHA widget appears on the Signup page (only when enabled)</Check>
          <Check tid="chk-captcha-block">Attempted signup without solving captcha — was rejected with "Captcha verification failed"</Check>
          <Check tid="chk-captcha-pass">Attempted signup after solving captcha — succeeded</Check>
        </ChecklistGroup>

        <ChecklistGroup title="3. Real AI Generation" tid="launch-ai">
          <Check tid="chk-fal-t2i">fal.ai enabled — generated a text-to-image and confirmed a real fal.ai URL (not the mock URLs) is returned</Check>
          <Check tid="chk-fal-i2i">Generated an image-to-image variation and confirmed 2 credits were deducted per image</Check>
          <Check tid="chk-fal-t2v">Generated an 8-second text-to-video and confirmed 10 credits deducted</Check>
          <Check tid="chk-fal-i2v">Animated a still image (10s) and confirmed 15 credits deducted</Check>
          <Check tid="chk-fal-storyboard">Generated a storyboard, then animated each scene end-to-end</Check>
          <Check tid="chk-fal-cost">Confirmed the fal.ai dashboard shows matching billed usage for the above tests</Check>
        </ChecklistGroup>

        <ChecklistGroup title="4. Credit System Integrity" tid="launch-credits">
          <Check tid="chk-credit-topbar">Credit balance in the top nav updates in real time after every generation</Check>
          <Check tid="chk-credit-block">Ran a user's credits to zero — new generation attempt blocked with the "Insufficient credits" upgrade modal</Check>
          <Check tid="chk-credit-tx-log">Every generation appears in the Credits → Transaction history with correct feature, delta, and balance_after</Check>
          <Check tid="chk-daily-limit">On a fresh trial user, hit the 10/day text-to-image limit — subsequent request refused with clear message</Check>
        </ChecklistGroup>

        <ChecklistGroup title="5. Failed-Generation Refunds" tid="launch-refunds">
          <Check tid="chk-refund-provider">Simulated a provider failure (temporarily bad model ID) — confirmed generation marks as failed and credits were refunded</Check>
          <Check tid="chk-refund-tx">Refund appears as a positive credit "refund" transaction in the ledger tied to the same generation_id</Check>
          <Check tid="chk-refund-ui">User sees a "Retry" button on the failed generation and an error toast explaining what happened</Check>
        </ChecklistGroup>

        <ChecklistGroup title="6. Stripe Test Mode — full dry run" tid="launch-stripe-test">
          <Check tid="chk-stripe-test-keys">Stripe pk_test + sk_test configured, integration toggled On, mode = Test</Check>
          <Check tid="chk-stripe-checkout-pack">Bought a 100-credit pack via Stripe Checkout using card 4242 4242 4242 4242 — redirected back with success</Check>
          <Check tid="chk-stripe-checkout-sub">Subscribed to Starter plan via Stripe Checkout with a test card</Check>
          <Check tid="chk-stripe-cancel">Canceled a Stripe Checkout session mid-flow — no credits granted, no half-state left in DB</Check>
          <Check tid="chk-stripe-webhook">Webhook endpoint configured in Stripe Dashboard (test-mode) pointing to /api/billing/webhook</Check>
          <Check tid="chk-stripe-webhook-secret">Webhook signing secret (whsec_...) saved in Admin → Integrations</Check>
          <Check tid="chk-stripe-webhook-fired">Test payment triggered checkout.session.completed → credits granted only after webhook received (verified in server logs)</Check>
          <Check tid="chk-stripe-refund">Issued a test refund from Stripe Dashboard — plan to handle refund reconciliation in your admin ledger</Check>
        </ChecklistGroup>

        <ChecklistGroup title="7. Security Review" tid="launch-security">
          <Check tid="chk-sec-secrets">No API keys visible in frontend source, network responses, or browser DevTools — verified via masked previews only</Check>
          <Check tid="chk-sec-cors">CORS_ORIGINS in backend .env restricted to your production domain (not "*")</Check>
          <Check tid="chk-sec-jwt">JWT_SECRET rotated to a strong random value in production .env</Check>
          <Check tid="chk-sec-enc">SETTINGS_ENCRYPTION_KEY rotated and backed up in a password manager</Check>
          <Check tid="chk-sec-admin">All admin accounts use strong unique passwords; /admin/* routes tested to reject non-admin JWTs</Check>
          <Check tid="chk-sec-https">Frontend served exclusively over HTTPS; no mixed content warnings</Check>
          <Check tid="chk-sec-webhook-sig">Webhook rejects requests with missing or invalid Stripe-Signature header</Check>
          <Check tid="chk-sec-bruteforce">Login endpoint tested against brute force — consider adding fail2ban / rate limit at the ingress</Check>
        </ChecklistGroup>

        <ChecklistGroup title="8. Production Domain & Ops" tid="launch-ops">
          <Check tid="chk-domain">Custom production domain connected (not the *.preview.emergentagent.com URL)</Check>
          <Check tid="chk-resend-domain">Resend sender domain matches production domain and shows "Verified" in Resend dashboard</Check>
          <Check tid="chk-recaptcha-domain">reCAPTCHA site key allowlist includes production domain</Check>
          <Check tid="chk-stripe-live-webhook">Separate Live-mode webhook endpoint added in Stripe Dashboard (different whsec_ from test)</Check>
          <Check tid="chk-tos">Terms of Service and Privacy Policy pages live and linked from footer</Check>
          <Check tid="chk-backups">MongoDB backups configured; verified you can restore from snapshot</Check>
        </ChecklistGroup>

        <div className="mt-6 p-4 rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/5 text-[#FBBF24] text-sm flex gap-3">
          <CheckSquare size={20} className="flex-shrink-0 mt-0.5" />
          <div><b>Only when every box above is checked</b> should you switch Stripe → Live Mode in Admin → Integrations. The "LIVE MODE" red badge is your final safeguard.</div>
        </div>
      </Section>
    </div>
  );
}
