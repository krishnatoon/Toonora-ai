import {
    Search,
    Filter,
    Star,
    Users,
    ImageIcon,
    Sparkles
} from "lucide-react";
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
  const [search, setSearch] = useState("");
const [category, setCategory] = useState("All");
    const [selectedCharacter, setSelectedCharacter] = useState(null);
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
  const filteredCharacters = chars.filter((character) => {
  const matchesSearch =
    character.name?.toLowerCase().includes(search.toLowerCase()) ||
    character.appearance?.toLowerCase().includes(search.toLowerCase());

  if (category === "All") return matchesSearch;

  return (
    matchesSearch &&
    character.art_style?.toLowerCase() === category.toLowerCase()
  );
});

  return (
    <div className="max-w-7xl mx-auto" data-testid="characters-page">
      <div className="mb-8 space-y-6">
  <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
    <div>
      <div className="mb-3 flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500">
          <Users className="h-6 w-6 text-white" />
        </div>

        <div>
          <h1 className="font-display text-4xl font-bold">
            Character Library
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Create reusable AI characters for every project.
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <div className="text-xs uppercase tracking-[0.18em] text-zinc-500">
            Characters
          </div>
          <div className="mt-1 text-xl font-bold text-white">
            {chars.length}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <div className="text-xs uppercase tracking-[0.18em] text-zinc-500">
            Cost
          </div>
          <div className="mt-1 text-xl font-bold text-yellow-400">
            5 credits
          </div>
        </div>
      </div>
    </div>

    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search characters..."
          className="w-full pl-10 lg:w-80"
        />
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button data-testid="new-character-btn" variant="gradient">
            <Plus size={14} className="mr-1" />
            New Character
          </Button>
        </DialogTrigger>

        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">
              New Character
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              data-testid="char-name"
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />

            <Input
              data-testid="char-age"
              placeholder="Age range (e.g. child, teen, adult)"
              value={form.age_range}
              onChange={(e) => setForm({ ...form, age_range: e.target.value })}
            />

            <Textarea
              data-testid="char-appearance"
              placeholder="Appearance"
              value={form.appearance}
              onChange={(e) => setForm({ ...form, appearance: e.target.value })}
            />

            <Input
              data-testid="char-clothing"
              placeholder="Clothing"
              value={form.clothing}
              onChange={(e) => setForm({ ...form, clothing: e.target.value })}
            />

            <Input
              data-testid="char-personality"
              placeholder="Personality"
              value={form.personality}
              onChange={(e) => setForm({ ...form, personality: e.target.value })}
            />

            <Input
              data-testid="char-style"
              placeholder="Art style"
              value={form.art_style}
              onChange={(e) => setForm({ ...form, art_style: e.target.value })}
            />

            <Button
              data-testid="char-save"
              onClick={create}
              disabled={loading}
              variant="gradient"
              className="w-full"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Create Character (5 credits)
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  </div>
</div>
      <div className="mb-6 flex flex-wrap gap-2">
  {["All", "3D cartoon", "anime", "realistic cinematic", "fantasy", "kids animation"].map((item) => (
    <button
      key={item}
      type="button"
      onClick={() => setCategory(item)}
      className={`rounded-full border px-4 py-2 text-sm transition ${
        category === item
          ? "border-violet-500 bg-violet-500/10 text-white"
          : "border-white/10 text-zinc-400 hover:border-white/20 hover:text-white"
      }`}
    >
      {item}
    </button>
  ))}
</div>

      <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {filteredCharacters.map((c) => (
          <div
  key={c.id}
              onClick={() => setSelectedCharacter(c)}
  className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition-all duration-300 hover:border-violet-500/40 hover:-translate-y-1 hover:shadow-2xl"
  data-testid={`char-${c.id}`}
>
  <div className="relative overflow-hidden">
    <img
      src={c.reference_image_url}
      alt={c.name}
      className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-110"
    />

    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

    <button
     onClick={(e) => {
  e.stopPropagation();
  del(c.id);
}}
      data-testid={`char-del-${c.id}`}
      className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white transition hover:bg-red-500"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  </div>

  <div className="space-y-3 p-4">
    <div className="flex items-center justify-between">
      <div>
        <h3 className="font-display text-lg font-bold">
          {c.name}
        </h3>

        <div className="mt-1 text-xs text-zinc-500">
          {c.art_style || "Custom Style"}
        </div>
      </div>

      <Star className="h-5 w-5 text-yellow-400" />
    </div>

    <p className="line-clamp-3 text-sm text-zinc-400">
      {c.appearance}
    </p>

    <div className="flex gap-2">
     <Button
  size="sm"
  variant="glass"
  className="flex-1"
  onClick={(e) => {
    e.stopPropagation();
    // We'll implement this later
  }}
>
  Use
</Button>

    <Button
  size="sm"
  variant="gradient"
  className="flex-1"
  onClick={(e) => {
    e.stopPropagation();
    // Edit dialog later
  }}
>
  Edit
</Button>
    </div>
  </div>
</div>
        ))}
     {filteredCharacters.length === 0 && (
  <div className="col-span-full py-16 text-center text-zinc-500">
    No characters found.
  </div>
)}
        {selectedCharacter && (
  <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-white/10 bg-[#0F0F11] p-6 shadow-2xl overflow-y-auto">

    <div className="flex items-center justify-between">
      <h2 className="font-display text-2xl font-bold">
        {selectedCharacter.name}
      </h2>

      <button
        onClick={() => setSelectedCharacter(null)}
        className="text-zinc-400 hover:text-white"
      >
        ✕
      </button>
    </div>

    <img
      src={selectedCharacter.reference_image_url}
      alt={selectedCharacter.name}
      className="mt-6 aspect-square w-full rounded-xl object-cover"
    />

    <div className="mt-6 space-y-5">

      <div>
        <div className="text-xs uppercase tracking-[0.2em] text-zinc-500">
          Art Style
        </div>

        <div className="mt-1">
          {selectedCharacter.art_style}
        </div>
      </div>

      <div>
        <div className="text-xs uppercase tracking-[0.2em] text-zinc-500">
          Appearance
        </div>

        <p className="mt-1 text-zinc-300">
          {selectedCharacter.appearance}
        </p>
      </div>

      <div>
        <div className="text-xs uppercase tracking-[0.2em] text-zinc-500">
          Personality
        </div>

        <p className="mt-1 text-zinc-300">
          {selectedCharacter.personality}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">

        <Button variant="gradient">
          Use in Image
        </Button>

        <Button variant="glass">
          Use in Video
        </Button>

      </div>

    </div>

  </div>
)}
    </div>
  );
}
