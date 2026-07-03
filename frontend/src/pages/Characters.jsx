import { useState, useEffect } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Trash2, Plus } from "lucide-react";

export default function Characters() {
  const [chars, setChars] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", age_range: "", appearance: "", clothing: "", personality: "", art_style: "" });

  const load = async () => { const { data } = await api.get("/characters"); setChars(data); };
  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!form.name) return toast.error("Name required");
    setLoading(true);
    try {
      await api.post("/characters", form);
      toast.success("Character created");
      setOpen(false); setForm({ name: "", age_range: "", appearance: "", clothing: "", personality: "", art_style: "" });
      await load();
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
    finally { setLoading(false); }
  };
  const del = async (id) => { await api.delete(`/characters/${id}`); load(); };

  return (
    <div className="max-w-7xl mx-auto" data-testid="characters-page">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold">Character Library</h1>
          <p className="text-zinc-500 text-sm mt-1">Reusable characters · 5 credits each</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="new-character-btn" className="bg-[#FA5252] hover:bg-[#E03131] rounded-lg"><Plus size={14} className="mr-1" /> New Character</Button>
          </DialogTrigger>
          <DialogContent className="bg-[#121214] border-white/10 text-white max-w-lg">
            <DialogHeader><DialogTitle className="font-display">New Character</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input data-testid="char-name" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-[#0A0A0B] border-white/10" />
              <Input data-testid="char-age" placeholder="Age range (e.g. child, teen, adult)" value={form.age_range} onChange={(e) => setForm({ ...form, age_range: e.target.value })} className="bg-[#0A0A0B] border-white/10" />
              <Textarea data-testid="char-appearance" placeholder="Appearance" value={form.appearance} onChange={(e) => setForm({ ...form, appearance: e.target.value })} className="bg-[#0A0A0B] border-white/10" />
              <Input data-testid="char-clothing" placeholder="Clothing" value={form.clothing} onChange={(e) => setForm({ ...form, clothing: e.target.value })} className="bg-[#0A0A0B] border-white/10" />
              <Input data-testid="char-personality" placeholder="Personality" value={form.personality} onChange={(e) => setForm({ ...form, personality: e.target.value })} className="bg-[#0A0A0B] border-white/10" />
              <Input data-testid="char-style" placeholder="Art style" value={form.art_style} onChange={(e) => setForm({ ...form, art_style: e.target.value })} className="bg-[#0A0A0B] border-white/10" />
              <Button data-testid="char-save" onClick={create} disabled={loading} className="w-full bg-[#FA5252] hover:bg-[#E03131]">
                {loading ? <Loader2 className="animate-spin mr-2" size={14} /> : null} Create Character (5 credits)
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {chars.map((c) => (
          <div key={c.id} className="rounded-xl border border-white/10 bg-[#121214] overflow-hidden group" data-testid={`char-${c.id}`}>
            <img src={c.reference_image_url} alt="" className="aspect-square w-full object-cover group-hover:scale-[1.02] transition-transform" />
            <div className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display font-semibold">{c.name}</div>
                  <div className="text-xs text-zinc-500 mt-1">{c.art_style || "—"}</div>
                </div>
                <button onClick={() => del(c.id)} data-testid={`char-del-${c.id}`} className="text-zinc-500 hover:text-[#FA5252]"><Trash2 size={14} /></button>
              </div>
              <p className="text-xs text-zinc-400 mt-2 line-clamp-2">{c.appearance}</p>
            </div>
          </div>
        ))}
        {chars.length === 0 && <div className="col-span-full text-zinc-500 text-center py-16">No characters yet.</div>}
      </div>
    </div>
  );
}
