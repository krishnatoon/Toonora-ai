import { useEffect, useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AlertCircle, CheckCircle2, Key, Trash2, Zap, Mail, CreditCard, Shield, Video } from "lucide-react";

const ICONS = { resend: Mail, fal: Zap, stripe: CreditCard, recaptcha: Shield, ffmpeg_export: Video };

export default function AdminSettings() {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState({});

  const load = async () => {
    const { data } = await api.get("/admin/settings");
    setItems(data);
  };
  useEffect(() => { load(); }, []);

  const toggle = async (name, enabled) => {
    setBusy(true);
    try { await api.put(`/admin/settings/${name}`, { enabled }); toast.success(enabled ? "Enabled" : "Disabled"); load(); }
    catch { toast.error("Failed"); } finally { setBusy(false); }
  };

  const saveKey = async (name) => {
    const val = editing[name] || {};
    if (!val.api_key && !val.from_email && !val.site_key && !val.publishable_key && !val.webhook_secret && !val.mode)
      return toast.error("Nothing to save");
    setBusy(true);
    try {
      await api.put(`/admin/settings/${name}`, {
        api_key: val.api_key || undefined,
        from_email: val.from_email || undefined,
        site_key: val.site_key || undefined,
        publishable_key: val.publishable_key || undefined,
        webhook_secret: val.webhook_secret || undefined,
        mode: val.mode || undefined,
      });
      toast.success("Saved (secrets encrypted)");
      setEditing({ ...editing, [name]: {} });
      load();
    } catch { toast.error("Failed"); } finally { setBusy(false); }
  };

  const testConn = async (name) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/admin/settings/${name}/test`);
      if (data.ok) toast.success(data.message);
      else toast.error(data.message || "Test failed");
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); } finally { setBusy(false); }
  };

  const clearKey = async (name) => {
    if (!window.confirm("Clear stored API key for this integration?")) return;
    await api.delete(`/admin/settings/${name}/key`); toast.success("Key cleared"); load();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6" data-testid="admin-settings-page">
      <div>
        <h1 className="font-display text-3xl font-bold">Integration Settings</h1>
        <p className="text-zinc-500 text-sm mt-1">
          Manage third-party integrations. API keys are encrypted at rest. Only masked previews are ever returned.
        </p>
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
                    <div className="font-display font-semibold text-lg">{it.label}</div>
                    <div className="flex items-center gap-2 text-xs mt-1">
                      {it.has_key ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400"><CheckCircle2 size={12} /> Key configured ({it.from_key_source})</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-zinc-500"><AlertCircle size={12} /> No key</span>
                      )}
                      {it.env_fallback_available && !it.has_key && <span className="text-zinc-500">· env fallback available</span>}
                    </div>
                    {it.has_key && <div className="mt-2 font-mono text-xs text-zinc-500">{it.masked_key}</div>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-500">{it.enabled ? "On" : "Off"}</span>
                  <Switch data-testid={`toggle-${it.name}`} checked={it.enabled} onCheckedChange={(v) => toggle(it.name, v)} disabled={busy} />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">API key</label>
                  <Input data-testid={`key-${it.name}`} type="password" placeholder={it.has_key ? "Enter new key to replace…" : "Paste API key"}
                    value={editState.api_key || ""}
                    onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, api_key: e.target.value } })}
                    className="mt-2 bg-[#0A0A0B] border-white/10 font-mono" />
                </div>
                {it.name === "resend" && (
                  <div>
                    <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">From email address</label>
                    <Input data-testid="from-email" placeholder={it.from_email || "onboarding@resend.dev"}
                      value={editState.from_email || ""}
                      onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, from_email: e.target.value } })}
                      className="mt-2 bg-[#0A0A0B] border-white/10" />
                    <div className="text-[11px] text-zinc-600 mt-1">Currently: <span className="text-zinc-400">{it.from_email}</span></div>
                  </div>
                )}
                {it.name === "recaptcha" && (
                  <div>
                    <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Site key (public)</label>
                    <Input data-testid="recap-site-key" placeholder={it.site_key || "6Lc..."}
                      value={editState.site_key || ""}
                      onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, site_key: e.target.value } })}
                      className="mt-2 bg-[#0A0A0B] border-white/10 font-mono" />
                    <div className="text-[11px] text-zinc-600 mt-1">Server-side secret is the API key above.</div>
                  </div>
                )}
                {it.name === "stripe" && (
                  <>
                    <div>
                      <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Publishable key (pk_)</label>
                      <Input data-testid="stripe-pk" placeholder={it.publishable_key || "pk_test_…"}
                        value={editState.publishable_key || ""}
                        onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, publishable_key: e.target.value } })}
                        className="mt-2 bg-[#0A0A0B] border-white/10 font-mono" />
                    </div>
                    <div>
                      <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Webhook signing secret (whsec_)</label>
                      <Input data-testid="stripe-whsec" type="password" placeholder={it.has_webhook_secret ? "•••• configured" : "whsec_…"}
                        value={editState.webhook_secret || ""}
                        onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, webhook_secret: e.target.value } })}
                        className="mt-2 bg-[#0A0A0B] border-white/10 font-mono" />
                    </div>
                    <div>
                      <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Mode</label>
                      <select data-testid="stripe-mode" value={editState.mode || it.mode || "test"}
                        onChange={(e) => setEditing({ ...editing, [it.name]: { ...editState, mode: e.target.value } })}
                        className="mt-2 w-full bg-[#0A0A0B] border border-white/10 rounded-md h-10 px-3 text-sm">
                        <option value="test">Test</option>
                        <option value="live">Live</option>
                      </select>
                      <div className="text-[11px] text-zinc-600 mt-1">Currently: <span className="text-zinc-400">{it.mode || "test"}</span></div>
                    </div>
                    <div className="col-span-full text-[11px] text-zinc-500">Webhook URL: <code className="text-zinc-300">{window.location.origin}/api/billing/webhook</code></div>
                  </>
                )}
                {it.name === "ffmpeg_export" && (
                  <div className="col-span-full text-xs text-zinc-500">
                    ffmpeg path: <code className="text-zinc-300">{it.ffmpeg_path}</code>. Export requires all scenes to have generated video clips.
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" data-testid={`save-${it.name}`} onClick={() => saveKey(it.name)} disabled={busy}
                  className="bg-[#FA5252] hover:bg-[#E03131]">Save</Button>
                <Button size="sm" variant="outline" data-testid={`test-${it.name}`} onClick={() => testConn(it.name)} disabled={busy}
                  className="border-white/10 bg-transparent hover:bg-white/5">Test connection</Button>
                {it.has_key && it.from_key_source === "database" && (
                  <Button size="sm" variant="ghost" data-testid={`clear-${it.name}`} onClick={() => clearKey(it.name)} disabled={busy}
                    className="text-[#FA5252] hover:bg-[#FA5252]/10"><Trash2 size={12} className="mr-1" /> Clear key</Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 rounded-lg border border-[#FBBF24]/20 bg-[#FBBF24]/5 text-[#FBBF24] text-sm">
        <b>Security:</b> All keys are encrypted with Fernet before storage. The frontend only ever receives masked previews (first 4 + last 4 chars). Full keys never leave the server after being saved.
      </div>
    </div>
  );
}
