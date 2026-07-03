import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AlertCircle, CheckCircle2, Key, Trash2, Zap, Mail, CreditCard, Shield, Video, AlertTriangle } from "lucide-react";

const ICONS = { resend: Mail, fal: Zap, stripe: CreditCard, recaptcha: Shield, ffmpeg_export: Video };
const WARN = {
  resend: { title: "Enable real email sending?", body: "Users will start receiving real verification and reset emails from your configured sender. Confirm your Resend domain is verified and quota is available." },
  fal: { title: "Enable real fal.ai generation?", body: "Image and video generations will call fal.ai and consume real API credits. Costs will accrue on your fal.ai account per generation." },
  stripe: { title: "Enable Stripe Checkout?", body: "Users will be redirected to real Stripe Checkout. In LIVE mode real cards will be charged. Verify test/live mode before enabling." },
  recaptcha: { title: "Enable CAPTCHA on signup?", body: "New signups will require solving reCAPTCHA. Wrong site key/secret can block all signups." },
  ffmpeg_export: { title: "Enable MP4 export?", body: "Server will download all scene video clips and stitch with ffmpeg. CPU/bandwidth heavy; ensure real clips exist first." },
};

function StatusBadge({ it }) {
  if (!it.enabled) return <span data-testid={`badge-${it.name}`} className="text-[10px] uppercase tracking-[0.15em] px-2 py-1 rounded-md bg-zinc-800 text-zinc-400 border border-white/10">Disabled</span>;
  if (!it.has_key && it.name !== "ffmpeg_export") return <span data-testid={`badge-${it.name}`} className="text-[10px] uppercase tracking-[0.15em] px-2 py-1 rounded-md bg-[#FBBF24]/10 text-[#FBBF24] border border-[#FBBF24]/20">Enabled · No Key</span>;
  if (it.name === "stripe") {
    const mode = it.mode || "test";
    return <span data-testid={`badge-${it.name}`} className={`text-[10px] uppercase tracking-[0.15em] px-2 py-1 rounded-md border ${mode === "live" ? "bg-[#FA5252]/10 text-[#FA5252] border-[#FA5252]/30" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"}`}>{mode === "live" ? "LIVE MODE" : "Test Mode"}</span>;
  }
  return <span data-testid={`badge-${it.name}`} className="text-[10px] uppercase tracking-[0.15em] px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Active</span>;
}

export default function AdminSettings() {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState({});
  const [confirm, setConfirm] = useState(null);

  const load = async () => { const { data } = await api.get("/admin/settings"); setItems(data); };
  useEffect(() => { load(); }, []);

  const requestToggle = (item, next) => {
    if (next) setConfirm({ name: item.name, label: item.label });
    else doToggle(item.name, false);
  };
  const doToggle = async (name, enabled) => {
    setBusy(true);
    try { await api.put(`/admin/settings/${name}`, { enabled }); toast.success(enabled ? "Enabled" : "Disabled"); load(); }
    catch { toast.error("Failed"); } finally { setBusy(false); setConfirm(null); }
  };
  const saveKey = async (name) => {
    const val = editing[name] || {};
    if (!val.api_key && !val.from_email && !val.site_key && !val.publishable_key && !val.webhook_secret && !val.mode) return toast.error("Nothing to save");
    setBusy(true);
    try {
      await api.put(`/admin/settings/${name}`, {
        api_key: val.api_key || undefined, from_email: val.from_email || undefined,
        site_key: val.site_key || undefined, publishable_key: val.publishable_key || undefined,
        webhook_secret: val.webhook_secret || undefined, mode: val.mode || undefined,
      });
      toast.success("Saved (encrypted). Integration remains disabled — toggle it on to activate.");
      setEditing({ ...editing, [name]: {} }); load();
    } catch { toast.error("Failed"); } finally { setBusy(false); }
  };
  const testConn = async (name) => {
    setBusy(true);
    try { const { data } = await api.post(`/admin/settings/${name}/test`); data.ok ? toast.success(data.message) : toast.error(data.message || "Test failed"); }
    catch (e) { toast.error(e?.response?.data?.detail || "Failed"); } finally { setBusy(false); }
  };
  const clearKey = async (name) => {
    if (!window.confirm("Clear stored API key?")) return;
    await api.delete(`/admin/settings/${name}/key`); toast.success("Key cleared"); load();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6" data-testid="admin-settings-page">
      <div>
        <h1 className="font-display text-3xl font-bold">Integration Settings</h1>
        <p className="text-zinc-500 text-sm mt-1">
          All integrations are OFF by default. Saving a key does NOT activate the integration — you must explicitly toggle it on and confirm the warning before activation.
          <Link to="/admin/help" className="text-[#FA5252] hover:underline ml-2" data-testid="link-setup-guide">Read the setup guide →</Link>
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
        {items.map(it => (
          <div key={it.name} className="p-3 rounded-lg border border-white/10 bg-[#121214]">
            <div className="text-zinc-500 uppercase tracking-[0.15em] text-[10px] mb-1.5">{it.name}</div>
            <StatusBadge it={it} />
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {items.map((it) => {
          const Icon = ICONS[it.name] || Key;
          const editState = editing[it.name] || {};
          return (
            <div key={it.name} data-testid={`integ-${it.name}`} className="p-6 rounded-xl border border-white/10 bg-[#121214]">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#FA5252]/10 border border-[#FA5252]/20 grid place-items-center text-[#FA5252]"><Icon size={18} /></div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="font-display font-semibold text-lg">{it.label}</div>
                      <StatusBadge it={it} />
                    </div>
                    <div className="flex items-center gap-2 text-xs mt-1">
                      {it.has_key ? <span className="inline-flex items-center gap-1 text-emerald-400"><CheckCircle2 size={12} /> Key configured ({it.from_key_source})</span>
                        : <span className="inline-flex items-center gap-1 text-zinc-500"><AlertCircle size={12} /> No key</span>}
                      {it.env_fallback_available && !it.has_key && <span className="text-zinc-500">· env fallback available</span>}
                    </div>
                    {it.has_key && <div className="mt-2 font-mono text-xs text-zinc-500">{it.masked_key}</div>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-500">{it.enabled ? "On" : "Off"}</span>
                  <Switch data-testid={`toggle-${it.name}`} checked={it.enabled} onCheckedChange={(v) => requestToggle(it, v)} disabled={busy} />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">API key (secret)</label>
                  <Input data-testid={`key-${it.name}`} type="password" placeholder={it.has_key ? "Enter new key to replace…" : "Paste API key"}
                    value={editState.api_key || ""} onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, api_key: e.target.value } })}
                    className="mt-2 bg-[#0A0A0B] border-white/10 font-mono" />
                </div>
                {it.name === "resend" && (
                  <div>
                    <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">From email address</label>
                    <Input data-testid="from-email" placeholder={it.from_email || "onboarding@resend.dev"} value={editState.from_email || ""}
                      onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, from_email: e.target.value } })}
                      className="mt-2 bg-[#0A0A0B] border-white/10" />
                    <div className="text-[11px] text-zinc-600 mt-1">Currently: <span className="text-zinc-400">{it.from_email}</span></div>
                  </div>
                )}
                {it.name === "recaptcha" && (
                  <div>
                    <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Site key (public)</label>
                    <Input data-testid="recap-site-key" placeholder={it.site_key || "6Lc..."} value={editState.site_key || ""}
                      onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, site_key: e.target.value } })}
                      className="mt-2 bg-[#0A0A0B] border-white/10 font-mono" />
                  </div>
                )}
                {it.name === "stripe" && (<>
                  <div>
                    <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Publishable key (pk_)</label>
                    <Input data-testid="stripe-pk" placeholder={it.publishable_key || "pk_test_…"} value={editState.publishable_key || ""}
                      onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, publishable_key: e.target.value } })}
                      className="mt-2 bg-[#0A0A0B] border-white/10 font-mono" />
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Webhook signing secret</label>
                    <Input data-testid="stripe-whsec" type="password" placeholder={it.has_webhook_secret ? "•••• configured" : "whsec_…"}
                      value={editState.webhook_secret || ""} onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, webhook_secret: e.target.value } })}
                      className="mt-2 bg-[#0A0A0B] border-white/10 font-mono" />
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Mode</label>
                    <select data-testid="stripe-mode" value={editState.mode || it.mode || "test"}
                      onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, mode: e.target.value } })}
                      className="mt-2 w-full bg-[#0A0A0B] border border-white/10 rounded-md h-10 px-3 text-sm">
                      <option value="test">Test</option><option value="live">Live (real charges)</option>
                    </select>
                  </div>
                  <div className="col-span-full text-[11px] text-zinc-500">Webhook URL: <code className="text-zinc-300">{window.location.origin}/api/billing/webhook</code></div>
                </>)}
                {it.name === "ffmpeg_export" && (
                  <div className="col-span-full text-xs text-zinc-500">ffmpeg path: <code className="text-zinc-300">{it.ffmpeg_path}</code> · Requires all storyboard scenes to have generated video clips.</div>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" data-testid={`save-${it.name}`} onClick={() => saveKey(it.name)} disabled={busy} className="bg-[#FA5252] hover:bg-[#E03131]">Save (stays disabled)</Button>
                <Button size="sm" variant="outline" data-testid={`test-${it.name}`} onClick={() => testConn(it.name)} disabled={busy} className="border-white/10 bg-transparent hover:bg-white/5">Test connection</Button>
                {it.has_key && it.from_key_source === "database" && (
                  <Button size="sm" variant="ghost" data-testid={`clear-${it.name}`} onClick={() => clearKey(it.name)} disabled={busy} className="text-[#FA5252] hover:bg-[#FA5252]/10"><Trash2 size={12} className="mr-1" /> Clear key</Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 rounded-lg border border-[#FBBF24]/20 bg-[#FBBF24]/5 text-[#FBBF24] text-sm">
        <b>Security:</b> All secrets encrypted with Fernet. Frontend only receives masked previews. Saving a key does NOT enable the integration — explicit toggle + confirmation required.
      </div>

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="bg-[#121214] border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display flex items-center gap-2 text-[#FA5252]"><AlertTriangle size={18} /> {confirm ? WARN[confirm.name]?.title : ""}</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400 leading-relaxed">
              {confirm ? WARN[confirm.name]?.body : ""}<br /><br />
              <span className="text-zinc-300">This switches the integration from mock/safe mode to real operation.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="confirm-cancel" className="bg-transparent border-white/10 hover:bg-white/5">Cancel</AlertDialogCancel>
            <AlertDialogAction data-testid="confirm-enable" onClick={() => confirm && doToggle(confirm.name, true)} className="bg-[#FA5252] hover:bg-[#E03131]">Yes, enable {confirm?.label}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
