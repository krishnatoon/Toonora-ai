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
    </div>
  );
}
