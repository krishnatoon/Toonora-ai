import { useState, useEffect } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Grid3x3, List, Copy, Trash2, Plus, Search } from "lucide-react";

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [view, setView] = useState("grid");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });

  const load = async () => { const { data } = await api.get("/projects"); setProjects(data); };
  useEffect(() => { load(); }, []);
  const filtered = projects.filter(p => p.name.toLowerCase().includes(q.toLowerCase()));
  const create = async () => {
    await api.post("/projects", form);
    toast.success("Project created");
    setOpen(false); setForm({ name: "", description: "" }); load();
  };
  const dup = async (id) => { await api.post(`/projects/${id}/duplicate`); load(); };
  const del = async (id) => { await api.delete(`/projects/${id}`); load(); };

  return (
    <div className="max-w-7xl mx-auto" data-testid="projects-page">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Projects</h1>
          <p className="text-zinc-500 text-sm mt-1">Organize your worlds</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <Input data-testid="proj-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="pl-9 w-48 bg-[#121214] border-white/10" />
          </div>
          <button onClick={() => setView("grid")} data-testid="view-grid" className={`p-2 rounded-lg border ${view === "grid" ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-500"}`}><Grid3x3 size={14} /></button>
          <button onClick={() => setView("list")} data-testid="view-list" className={`p-2 rounded-lg border ${view === "list" ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-500"}`}><List size={14} /></button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button data-testid="new-proj-btn" className="bg-[#FA5252] hover:bg-[#E03131]"><Plus size={14} className="mr-1" /> New</Button></DialogTrigger>
            <DialogContent className="bg-[#121214] border-white/10 text-white">
              <DialogHeader><DialogTitle className="font-display">New Project</DialogTitle></DialogHeader>
              <Input data-testid="proj-name" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-[#0A0A0B] border-white/10" />
              <Input data-testid="proj-desc" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-[#0A0A0B] border-white/10" />
              <Button data-testid="proj-save" onClick={create} className="bg-[#FA5252] hover:bg-[#E03131]">Create</Button>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {view === "grid" ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div key={p.id} data-testid={`proj-${p.id}`} className="rounded-xl border border-white/10 bg-[#121214] overflow-hidden group">
              {p.thumbnail ? <img src={p.thumbnail} alt="" className="aspect-video w-full object-cover" /> : <div className="aspect-video bg-gradient-to-br from-[#FA5252]/10 to-[#FBBF24]/10" />}
              <div className="p-4">
                <div className="font-display font-semibold">{p.name}</div>
                <div className="text-xs text-zinc-500 mt-1">{p.asset_count ?? 0} assets · {new Date(p.updated_at).toLocaleDateString()}</div>
                <p className="text-xs text-zinc-400 mt-2 line-clamp-2">{p.description}</p>
                <div className="mt-3 flex gap-2">
                  <button data-testid={`dup-${p.id}`} onClick={() => dup(p.id)} className="text-xs text-zinc-400 hover:text-white flex items-center gap-1"><Copy size={12} /> Duplicate</button>
                  <button data-testid={`del-${p.id}`} onClick={() => del(p.id)} className="text-xs text-zinc-400 hover:text-[#FA5252] flex items-center gap-1"><Trash2 size={12} /> Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-[#121214] overflow-hidden">
          {filtered.map((p) => (
            <div key={p.id} className="flex items-center gap-4 p-4 border-b border-white/5 last:border-0">
              {p.thumbnail && <img src={p.thumbnail} className="w-16 h-16 rounded-lg object-cover" alt="" />}
              <div className="flex-1"><div className="font-semibold">{p.name}</div><div className="text-xs text-zinc-500">{p.asset_count ?? 0} assets</div></div>
              <button onClick={() => dup(p.id)} className="text-zinc-400 hover:text-white text-xs">Duplicate</button>
              <button onClick={() => del(p.id)} className="text-zinc-400 hover:text-[#FA5252] text-xs">Delete</button>
            </div>
          ))}
        </div>
      )}
      {filtered.length === 0 && <div className="text-zinc-500 text-center py-16">No projects match your search.</div>}
    </div>
  );
}
