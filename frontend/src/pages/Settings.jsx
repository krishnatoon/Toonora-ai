import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Settings() {
  const { user, logout } = useAuth();
  return (
    <div className="max-w-3xl mx-auto space-y-6" data-testid="settings-page">
      <div>
        <h1 className="font-display text-3xl font-bold">Profile & Settings</h1>
        <p className="text-zinc-500 text-sm mt-1">Manage your studio account.</p>
      </div>
      <div className="p-6 rounded-xl border border-white/10 bg-[#121214] space-y-4">
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Display name</label>
          <Input value={user?.display_name || ""} disabled className="mt-2 bg-[#0A0A0B] border-white/10" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Email</label>
          <Input value={user?.email || ""} disabled className="mt-2 bg-[#0A0A0B] border-white/10" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Subscription</label>
          <div className="mt-2 text-zinc-300">{user?.subscription?.plan ? `${user.subscription.plan} · renews ${new Date(user.subscription.renews_at).toLocaleDateString()}` : "Free trial"}</div>
        </div>
      </div>
      <Button variant="outline" onClick={logout} data-testid="settings-logout" className="border-[#FA5252]/30 text-[#FA5252] hover:bg-[#FA5252]/10">Sign out</Button>
    </div>
  );
}
