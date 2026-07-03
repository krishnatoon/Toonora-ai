import { useEffect, useState, useRef } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

export default function Credits() {
  const { user, refresh } = useAuth();
  const [txs, setTxs] = useState([]);
  const [cfg, setCfg] = useState({ packs: {}, plans: {}, costs: {} });
  const [busy, setBusy] = useState(false);
  const [pollStatus, setPollStatus] = useState(null); // {state:"pending"|"paid"|"expired", message}
  const pollRef = useRef(false);

  useEffect(() => {
    api.get("/transactions").then(r => setTxs(r.data));
    api.get("/billing/config").then(r => setCfg(r.data));
  }, []);

  // Handle Stripe redirect: ?session_id=... or ?canceled=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get("session_id");
    const canceled = params.get("canceled");
    if (canceled) {
      toast.info("Payment canceled");
      window.history.replaceState({}, "", "/credits");
      return;
    }
    if (sid && !pollRef.current) {
      pollRef.current = true;
      pollCheckout(sid, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pollCheckout = async (sid, attempt) => {
    const MAX = 8;
    if (attempt >= MAX) {
      setPollStatus({ state: "timeout", message: "Still processing — check back in a minute." });
      return;
    }
    setPollStatus({ state: "pending", message: "Verifying payment…" });
    try {
      const { data } = await api.get(`/billing/checkout/status/${sid}`);
      if (data.payment_status === "paid") {
        setPollStatus({ state: "paid", message: `Payment confirmed · +${data.credits} credits` });
        toast.success(`Credits added · +${data.credits}`);
        await refresh();
        const r = await api.get("/transactions"); setTxs(r.data);
        window.history.replaceState({}, "", "/credits");
        return;
      }
      if (data.status === "expired") {
        setPollStatus({ state: "expired", message: "Session expired." });
        return;
      }
      setTimeout(() => pollCheckout(sid, attempt + 1), 2000);
    } catch {
      setTimeout(() => pollCheckout(sid, attempt + 1), 2000);
    }
  };

  const buy = async (pack) => {
    setBusy(true);
    try {
      const { data } = await api.post("/billing/checkout", {
        kind: "pack", identifier: pack, origin_url: window.location.origin,
      });
      if (data.checkout_url) { window.location.href = data.checkout_url; return; }
      toast.success(data.mock ? "Credits added (test mode)" : "Credits added");
      await refresh(); const r = await api.get("/transactions"); setTxs(r.data);
    } catch { toast.error("Payment failed"); } finally { setBusy(false); }
  };
  const subscribe = async (plan) => {
    setBusy(true);
    try {
      const { data } = await api.post("/billing/checkout", {
        kind: "subscription", identifier: plan, origin_url: window.location.origin,
      });
      if (data.checkout_url) { window.location.href = data.checkout_url; return; }
      toast.success(data.mock ? `Subscribed to ${plan} (test mode)` : `Subscribed to ${plan}`);
      await refresh(); const r = await api.get("/transactions"); setTxs(r.data);
    } catch { toast.error("Subscription failed"); } finally { setBusy(false); }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8" data-testid="credits-page">
      <div>
        <h1 className="font-display text-3xl font-bold">Credits & Subscription</h1>
        <p className="text-zinc-500 text-sm mt-1">Current balance: <span className="text-[#FBBF24] font-mono font-bold">{user?.credits ?? 0}</span></p>
      </div>

      {pollStatus && (
        <div
          data-testid="poll-status"
          className={`rounded-xl border p-4 text-sm ${
            pollStatus.state === "paid" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" :
            pollStatus.state === "expired" ? "border-[#FA5252]/30 bg-[#FA5252]/10 text-[#FA5252]" :
            "border-white/10 bg-[#121214] text-zinc-300"
          }`}
        >
          {pollStatus.message}
        </div>
      )}

      <section>
        <h2 className="font-display text-xl font-semibold mb-4">Subscription plans</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {Object.entries(cfg.plans).map(([k, p]) => (
            <div key={k} data-testid={`plan-${k}`} className="p-6 rounded-xl border border-white/10 bg-[#121214]">
              <div className="font-display text-2xl font-bold capitalize">{k}</div>
              <div className="mt-3 mb-4"><span className="font-display text-4xl font-black">${p.price}</span><span className="text-zinc-500">/mo</span></div>
              <div className="text-sm text-zinc-400 mb-4"><Check size={12} className="inline text-[#FBBF24] mr-1" /> {p.credits} credits monthly</div>
              <Button data-testid={`sub-${k}`} disabled={busy} onClick={() => subscribe(k)}
                className={`w-full ${user?.subscription?.plan === k ? "bg-white/10" : "bg-[#FA5252] hover:bg-[#E03131]"}`}>
                {user?.subscription?.plan === k ? "Current" : "Subscribe"}
              </Button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold mb-4">One-time credit packs</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {Object.entries(cfg.packs).map(([k, p]) => (
            <div key={k} data-testid={`pack-${k}`} className="p-6 rounded-xl border border-white/10 bg-[#121214]">
              <div className="font-display text-3xl font-bold text-[#FBBF24]">{p.credits}</div>
              <div className="text-zinc-500 text-xs uppercase tracking-[0.2em] mt-1">credits</div>
              <div className="mt-3 mb-4 font-display text-2xl">${p.price}</div>
              <Button data-testid={`buy-${k}`} onClick={() => buy(k)} disabled={busy}
                className="w-full bg-white/5 hover:bg-white/10 border border-white/10">Buy pack</Button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold mb-4">Transaction history</h2>
        <div className="rounded-xl border border-white/10 bg-[#121214] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-white/5 text-zinc-500 text-xs uppercase tracking-[0.2em]">
              <tr><th className="text-left p-3">Date</th><th className="text-left p-3">Feature</th><th className="text-left p-3">Type</th><th className="text-right p-3">Delta</th><th className="text-right p-3">Balance</th></tr>
            </thead>
            <tbody>
              {txs.map((t) => (
                <tr key={t.id} className="border-b border-white/5 last:border-0" data-testid={`tx-${t.id}`}>
                  <td className="p-3 text-zinc-400 font-mono text-xs">{new Date(t.created_at).toLocaleString()}</td>
                  <td className="p-3">{t.feature}</td>
                  <td className="p-3 text-zinc-400">{t.type}</td>
                  <td className={`p-3 text-right font-mono ${t.delta > 0 ? "text-emerald-400" : t.delta < 0 ? "text-[#FA5252]" : "text-zinc-500"}`}>{t.delta > 0 ? "+" : ""}{t.delta}</td>
                  <td className="p-3 text-right font-mono">{t.balance_after}</td>
                </tr>
              ))}
              {txs.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-zinc-500">No transactions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
