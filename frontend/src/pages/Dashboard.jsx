import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ImageIcon, Film, Video, Layout, Sparkles, TrendingUp } from "lucide-react";

export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [projects, setProjects] = useState([]);
  const [gens, setGens] = useState([]);

  useEffect(() => {
    (async () => {
      const [p, g] = await Promise.all([api.get("/projects"), api.get("/generations?limit=6")]);
      setProjects(p.data); setGens(g.data);
    })();
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-8" data-testid="dashboard-page">
      <div className="fade-up">
        <div className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2">Welcome back</div>
        <h1 className="font-display text-4xl md:text-5xl font-bold">{user?.display_name} 👋</h1>
        <p className="text-zinc-400 mt-2">Your studio is ready. What are you making today?</p>
      </div>

      {!user?.email_verified && (
        <div className="p-4 rounded-xl border border-[#FBBF24]/20 bg-[#FBBF24]/5 text-[#FBBF24] text-sm" data-testid="verify-banner">
          Please verify your email to unlock generation. <button className="underline ml-2" onClick={() => nav("/verify")}>Verify now →</button>
        </div>
      )}

      {/* Quick Create */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: ImageIcon, label: "Create Image", to: "/create-image", id: "quick-image", color: "#FA5252" },
          { icon: Film, label: "Animate Image", to: "/animate-image", id: "quick-animate", color: "#FBBF24" },
          { icon: Video, label: "Create Video", to: "/create-video", id: "quick-video", color: "#FA5252" },
          { icon: Layout, label: "Storyboard", to: "/storyboard", id: "quick-storyboard", color: "#FBBF24" },
        ].map((c) => (
          <button key={c.id} onClick={() => nav(c.to)} data-testid={c.id}
            className="text-left p-5 rounded-xl border border-white/[0.08] bg-[#121214] hover:border-white/[0.2] hover:bg-[#1A1A1D] transition-all group">
            <c.icon size={20} style={{ color: c.color }} className="mb-3" />
            <div className="font-semibold">{c.label}</div>
            <div className="text-xs text-zinc-500 mt-1">Start now →</div>
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Credits" value={user?.credits ?? 0} icon={Sparkles} testid="stat-credits" />
        <StatCard label="Projects" value={projects.length} icon={Layout} testid="stat-projects" />
        <StatCard label="Generations" value={gens.length} icon={TrendingUp} testid="stat-gens" />
      </div>

      {/* Recent projects */}
      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-2xl font-semibold">Recent projects</h2>
          <Button variant="ghost" size="sm" onClick={() => nav("/projects")} data-testid="view-all-projects">View all →</Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.slice(0, 3).map((p) => (
            <div key={p.id} onClick={() => nav("/projects")} data-testid={`project-card-${p.id}`}
              className="rounded-xl overflow-hidden border border-white/[0.08] bg-[#121214] hover:border-white/[0.2] transition-all cursor-pointer group">
              {p.thumbnail ? (
                <img src={p.thumbnail} alt="" className="aspect-video w-full object-cover group-hover:scale-[1.02] transition-transform" />
              ) : <div className="aspect-video bg-gradient-to-br from-[#FA5252]/10 to-[#FBBF24]/10" />}
              <div className="p-4">
                <div className="font-semibold">{p.name}</div>
                <div className="text-xs text-zinc-500 mt-1">{p.asset_count ?? 0} assets</div>
              </div>
            </div>
          ))}
          {projects.length === 0 && <div className="text-zinc-500 col-span-full text-sm">No projects yet. Create your first!</div>}
        </div>
      </section>

      {/* Recent generations */}
      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-2xl font-semibold">Recent creations</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {gens.filter(g => g.outputs?.length).slice(0, 6).map((g) => (
            <div key={g.id} data-testid={`gen-${g.id}`} className="rounded-lg overflow-hidden border border-white/[0.08] bg-[#121214]">
              {g.type === "image" ? <img src={g.outputs[0].url} alt="" className="aspect-square w-full object-cover" /> :
                <video src={g.outputs[0].url} className="aspect-square w-full object-cover" muted />}
            </div>
          ))}
          {gens.length === 0 && <div className="col-span-full text-zinc-500 text-sm">No creations yet.</div>}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, testid }) {
  return (
    <div className="p-5 rounded-xl border border-white/[0.08] bg-[#121214]" data-testid={testid}>
      <div className="flex items-center justify-between mb-2"><span className="text-xs uppercase tracking-[0.2em] text-zinc-500">{label}</span><Icon size={14} className="text-[#FA5252]" /></div>
      <div className="font-display text-3xl font-bold">{value}</div>
    </div>
  );
}
