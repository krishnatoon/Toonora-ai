import { useAuth } from "@/context/AuthContext";

import {
  PromptTemplates,
  GenerationStats,
  CreditInfo,
  GenerationQueue,
  GalleryToolbar,
} from "@/components/studio";
import { useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";

const STYLES = ["cinematic", "cartoon", "anime", "fantasy", "realistic", "kids story"];
const CAMERAS = ["static", "zoom in", "zoom out", "pan left", "pan right", "orbit", "cinematic tracking"];

export default function CreateVideo() {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState("");
  const [neg, setNeg] = useState("");
  const [style, setStyle] = useState("cinematic");
  const [camera, setCamera] = useState("static");
  const [duration, setDuration] = useState(8);
  const [ratio, setRatio] = useState("16:9");
  const [loading, setLoading] = useState(false);
  const [video, setVideo] = useState(null);
  const [gallerySearch, setGallerySearch] = useState("");
const [galleryView, setGalleryView] = useState("grid");

const queue = loading
  ? [
      {
        id: "video",
        title: "Generating Video",
        description: "AI is rendering your video...",
        status: "processing",
        progress: 65,
      },
    ]
  : [];
  const cost = duration === 8 ? 10 : 15;
  const filteredResults = results.filter((item) =>
  (item.url || "")
    .toLowerCase()
    .includes(gallerySearch.toLowerCase())
);

  const generate = async () => {
    if (!prompt) return toast.error("Enter a prompt");
    setLoading(true);
    try {
      const { data } = await api.post("/generate/video", {
        prompt, negative_prompt: neg, style, camera, duration, aspect_ratio: ratio,
      });
      setVideo(data.outputs[0]);
      toast.success("Video ready");
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-7xl mx-auto grid lg:grid-cols-[380px_1fr] gap-6" data-testid="create-video-page">
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-3xl font-bold">Create Video</h1>
          <p className="text-zinc-500 text-sm mt-1">Text-to-video · 10 credits (8s) / 15 credits (10s)</p>
        </div>
        <div>
           <PromptTemplates
    onSelect={(value) => setPrompt(value)}
  />

          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Prompt</label>
          <Textarea data-testid="video-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5}
            placeholder="A vast alien desert, twin suns setting, a lone traveler on horseback…"
            className="mt-2 bg-[#121214] border-white/10" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Negative prompt</label>
          <Input data-testid="video-neg" value={neg} onChange={(e) => setNeg(e.target.value)} className="mt-2 bg-[#121214] border-white/10" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Style</label>
          <div className="flex flex-wrap gap-2">
            {STYLES.map((s) => <button key={s} data-testid={`vstyle-${s.replace(/\s/g,"-")}`} onClick={() => setStyle(s)}
              className={`text-xs px-3 py-1.5 rounded-lg border ${style === s ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{s}</button>)}
          </div>
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Camera</label>
          <div className="flex flex-wrap gap-2">
            {CAMERAS.map((c) => <button key={c} data-testid={`vcam-${c.replace(/\s/g,"-")}`} onClick={() => setCamera(c)}
              className={`text-xs px-3 py-1.5 rounded-lg border ${camera === c ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{c}</button>)}
          </div>
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Duration</label>
          <div className="flex gap-2">
            {[8, 10].map((d) => <button key={d} data-testid={`vdur-${d}`} onClick={() => setDuration(d)}
              className={`text-xs px-4 py-2 rounded-lg border font-mono ${duration === d ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{d}s</button>)}
          </div>
        </div>
        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Aspect ratio</label>
          <div className="flex gap-2">
            {["16:9", "9:16", "1:1"].map((r) => <button key={r} data-testid={`var-${r}`} onClick={() => setRatio(r)}
              className={`text-xs px-4 py-2 rounded-lg border font-mono ${ratio === r ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{r}</button>)}
          </div>
        </div>
       <CreditInfo
  balance={user?.credits ?? 0}
  cost={cost}
  loading={loading}
  actionLabel="Generate Video"
  onAction={generate}
/>
      </div>
      <div className="rounded-xl border border-white/[0.08] bg-[#121214] p-6 min-h-[400px]">
        <GenerationStats
  images={0}
  videos={video ? 1 : 0}
  creditsUsed={video ? cost : 0}
  runs={video ? 1 : 0}
/>

<GenerationQueue items={queue} />

<GalleryToolbar
  query={gallerySearch}
  onQueryChange={setGallerySearch}
  view={galleryView}
  onViewChange={setGalleryView}
  onDownloadAll={() => {}}
/>
        <h2 className="font-display text-xl font-semibold mb-4">Preview</h2>
        {loading && <div className="aspect-video bg-white/5 rounded-lg animate-pulse grid place-items-center text-zinc-500">Rendering…</div>}
        {!loading && !video && <div className="text-zinc-500 text-sm">Your video will appear here.</div>}
        {!loading && video && <video src={video.url} controls className="w-full rounded-lg border border-white/10" />}
      </div>
    </div>
  );
}
