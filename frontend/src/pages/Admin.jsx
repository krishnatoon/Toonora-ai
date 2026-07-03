import { useState, useEffect } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function Admin() {
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState("");
  const [logs, setLogs] = useState({ generations: [], payments: [] });

  const load = async () => {
    const [s, u, l] = await Promise.all([api.get("/admin/stats"), api.get(`/admin/users?q=${q}`), api.get("/admin/logs")]);
    setStats(s.data); setUsers(u.data); setLogs(l.data);
  };
  useEffect(() => { load(); }, []);

  const addCredits = async (uid) => {
    const amt = prompt("Credit delta (+/-):"); if (!amt) return;
    await api.post("/admin/users/credits", { user_id: uid, delta: parseInt(amt), reason: "admin" });
    toast.success("Updated"); load();
  };
  const toggleBan = async (u) => {
    await api.post("/admin/users/ban", { user_id: u.id, banned: !u.banned });
    toast.success(!u.banned ? "Banned" : "Unbanned"); load();
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6" data-testid="admin-page">
      <h1 className="font-display text-3xl font-bold">Admin</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Object.entries(stats).map(([k, v]) => (
          <div key={k} className="p-4 rounded-xl border border-white/10 bg-[#121214]">
            <div className="text-xs uppercase tracking-[0.2em] text-zinc-500">{k.replace(/_/g, " ")}</div>
            <div className="font-display text-2xl font-bold mt-1">{v}</div>
          </div>
        ))}
      </div>

      <Tabs defaultValue="users">
        <TabsList className="bg-[#121214] border border-white/10">
          <TabsTrigger data-testid="tab-users" value="users">Users</TabsTrigger>
          <TabsTrigger data-testid="tab-gens" value="gens">Generation Logs</TabsTrigger>
          <TabsTrigger data-testid="tab-pays" value="pays">Payment Logs</TabsTrigger>
        </TabsList>
        <TabsContent value="users">
          <div className="flex gap-2 mb-4">
            <Input data-testid="admin-search" placeholder="Search email…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm bg-[#121214] border-white/10" />
            <Button onClick={load} className="bg-[#FA5252] hover:bg-[#E03131]">Search</Button>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#121214] overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-white/5 text-zinc-500 text-xs uppercase tracking-[0.2em]"><tr>
                <th className="text-left p-3">Email</th><th className="text-left p-3">Verified</th><th className="text-right p-3">Credits</th><th className="text-left p-3">Sub</th><th className="p-3">Actions</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-white/5">
                    <td className="p-3">{u.email}</td>
                    <td className="p-3">{u.email_verified ? "✓" : "—"}</td>
                    <td className="p-3 text-right font-mono">{u.credits}</td>
                    <td className="p-3">{u.subscription?.plan || "trial"}</td>
                    <td className="p-3 text-right space-x-2">
                      <button onClick={() => addCredits(u.id)} className="text-[#FBBF24] hover:underline text-xs">+/- credits</button>
                      <button onClick={() => toggleBan(u)} className="text-[#FA5252] hover:underline text-xs">{u.banned ? "Unban" : "Ban"}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
        <TabsContent value="gens">
          <LogTable rows={logs.generations} cols={["created_at", "type", "mode", "status", "credits_used", "provider"]} />
        </TabsContent>
        <TabsContent value="pays">
          <LogTable rows={logs.payments} cols={["created_at", "type", "plan", "pack", "amount", "credits", "status"]} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LogTable({ rows, cols }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#121214] overflow-hidden">
      <table className="w-full text-sm">
        <thead className="border-b border-white/5 text-zinc-500 text-xs uppercase tracking-[0.2em]">
          <tr>{cols.map(c => <th key={c} className="text-left p-3">{c.replace(/_/g, " ")}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-white/5">{cols.map(c => <td key={c} className="p-3 text-zinc-400">{String(r[c] ?? "—")}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
