import { useState, useEffect } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Loader2, Film, ImageIcon } from "lucide-react";

export default function Storyboard() {
  const [idea, setIdea] = useState("");
  const [num, setNum] = useState(4);
  const [style, setStyle] = useState("cinematic");
  const [loading, setLoading] = useState(false);
  const [sb, setSb] = useState(null);
  const [sbList, setSbList] = useState([]);
  const [drag, setDrag] = useState(null);

  useEffect(() => { api.get("/storyboards").then(r => setSbList(r.data)); }, []);

  const generate = async () => {
    if (!idea) return toast.error("Enter an idea");
    setLoading(true);
    try {
      const { data } = await api.post("/storyboard", { idea, num_scenes: num, style });
      setSb(data);
      setSbList([data, ...sbList]);
      toast.success("Storyboard generated");
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
    finally { setLoading(false); }
  };

  const generateImage = async (scene) => {
    try {
      toast.info("Generating scene image…");
      const { data } = await api.post("/generate/image", {
        prompt: scene.image_prompt, style, aspect_ratio: "16:9", count: 1, quality: "standard",
      });
      const url = data.outputs[0].url;
      const scenes = sb.scenes.map(s => s.id === scene.id ? { ...s, image_url: url } : s);
      const updated = { ...sb, scenes };
      setSb(updated);
      await api.patch(`/storyboards/${sb.id}`, { scenes });
    } catch (e) { toast.error("Failed"); }
  };
  const animateScene = async (scene) => {
    if (!scene.image_url) return toast.error("Generate image first");
    try {
      toast.info("Animating scene…");
      const { data } = await api.post("/generate/video", {
        prompt: scene.video_prompt, style, camera: "static",
        duration: scene.duration || 8, aspect_ratio: "16:9",
        source_image_url: scene.image_url,
      });
      const url = data.outputs[0].url;
      const scenes = sb.scenes.map(s => s.id === scene.id ? { ...s, video_url: url } : s);
      const updated = { ...sb, scenes };
      setSb(updated);
      await api.patch(`/storyboards/${sb.id}`, { scenes });
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
  };
  const onDrop = async (idx) => {
    if (drag === null || drag === idx) return;
    const scenes = [...sb.scenes];
    const [moved] = scenes.splice(drag, 1);
    scenes.splice(idx, 0, moved);
    scenes.forEach((s, i) => s.order = i);
    setSb({ ...sb, scenes }); setDrag(null);
    await api.patch(`/storyboards/${sb.id}`, { scenes });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6" data-testid="storyboard-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Storyboard</h1>
          <p className="text-zinc-500 text-sm mt-1">AI-plotted scenes. Free · Fair use 3/day on trial.</p>
        </div>
      </div>

      <div className="p-6 rounded-xl border border-white/10 bg-[#121214]">
        <Textarea data-testid="sb-idea" value={idea} onChange={(e) => setIdea(e.target.value)} rows={3}
          placeholder="Story idea: a lonely lighthouse keeper discovers a message in a bottle from the future…"
          className="bg-[#0A0A0B] border-white/10 mb-3" />
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">Scenes</span>
            <Input data-testid="sb-scenes" type="number" min={2} max={12} value={num} onChange={(e) => setNum(parseInt(e.target.value || "4"))}
              className="w-20 bg-[#0A0A0B] border-white/10" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">Style</span>
            <Input data-testid="sb-style" value={style} onChange={(e) => setStyle(e.target.value)}
              className="w-40 bg-[#0A0A0B] border-white/10" />
          </div>
          <Button data-testid="sb-generate" onClick={generate} disabled={loading} className="ml-auto bg-[#FA5252] hover:bg-[#E03131] rounded-lg">
            {loading ? <Loader2 className="animate-spin mr-2" size={14} /> : null} Generate scenes
          </Button>
        </div>
      </div>

      {sb && (
        <div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sb.scenes.map((s, i) => (
              <div key={s.id} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => onDrop(i)}
                className="p-4 rounded-xl border border-white/10 bg-[#121214] hover:border-white/20 cursor-grab" data-testid={`scene-${i}`}>
                <div className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2">Scene {i + 1}</div>
                <div className="font-display font-semibold mb-2">{s.title}</div>
                {s.image_url ? (
                  <div className="relative rounded-lg overflow-hidden aspect-video mb-3">
                    {s.video_url ? <video src={s.video_url} controls className="w-full h-full object-cover" /> :
                      <img src={s.image_url} alt="" className="w-full h-full object-cover" />}
                  </div>
                ) : <div className="aspect-video rounded-lg bg-white/5 mb-3" />}
                <p className="text-sm text-zinc-400 line-clamp-3 mb-3">{s.description}</p>
                <div className="flex gap-2">
                  <Button size="sm" data-testid={`sb-img-${i}`} onClick={() => generateImage(s)} variant="outline"
                    className="flex-1 border-white/10 bg-transparent hover:bg-white/5 text-xs">
                    <ImageIcon size={12} className="mr-1" /> Image
                  </Button>
                  <Button size="sm" data-testid={`sb-anim-${i}`} onClick={() => animateScene(s)} variant="outline"
                    className="flex-1 border-white/10 bg-transparent hover:bg-white/5 text-xs">
                    <Film size={12} className="mr-1" /> Animate
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 p-4 rounded-xl border border-white/10 bg-[#121214]">
            <div className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-3">Timeline</div>
            <div className="flex gap-2 overflow-x-auto">
              {sb.scenes.filter(s => s.video_url || s.image_url).map((s, i) => (
                <div key={s.id} className="flex-shrink-0 w-32 aspect-video rounded border border-white/10 overflow-hidden bg-black">
                  {s.video_url ? <video src={s.video_url} muted className="w-full h-full object-cover" /> :
                    <img src={s.image_url} alt="" className="w-full h-full object-cover" />}
                </div>
              ))}
              {!sb.scenes.some(s => s.image_url) && <div className="text-zinc-500 text-sm">Generate scene images to see the timeline.</div>}
            </div>
            <Button data-testid="export-project" className="mt-4 bg-[#FBBF24] text-black hover:bg-[#F59E0B] rounded-lg"
              onClick={async () => {
                try {
                  const { data } = await api.post(`/storyboards/${sb.id}/export`);
                  toast.success(`Exported ${data.scene_count} scenes`);
                  window.open(`${process.env.REACT_APP_BACKEND_URL}${data.download_url}`, "_blank");
                } catch (e) { toast.error(e?.response?.data?.detail || "Export failed"); }
              }}>Export Project (MP4)</Button>
          </div>
        </div>
      )}
    </div>
  );
}
