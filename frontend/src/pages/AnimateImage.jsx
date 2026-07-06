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
import { Loader2, Upload } from "lucide-react";

const CAMERAS = ["static", "zoom in", "zoom out", "pan left", "pan right", "orbit", "cinematic tracking"];

export default function AnimateImage() {
  const { user } = useAuth();
  const [source, setSource] = useState("");
  const [prompt, setPrompt] = useState("");
  const [camera, setCamera] = useState("static");
  const [intensity, setIntensity] = useState("medium");
  const [duration, setDuration] = useState(8);
  const [ratio, setRatio] = useState("16:9");
  const [loading, setLoading] = useState(false);
  const [video, setVideo] = useState(null);
  const [gallerySearch, setGallerySearch] = useState("");
const [galleryView, setGalleryView] = useState("grid");

const queue = loading
  ? [
      {
        id: "animate",
        title: "Animating Image",
        description: "AI is creating animation...",
        status: "processing",
        progress: 65,
      },
    ]
  : [];
  const cost = duration === 8 ? 10 : 15;

  const generate = async () => {
    if (!source) return toast.error("Provide a source image URL");
    setLoading(true);
    try {
      const { data } = await api.post("/generate/video", {
        prompt, style: "cinematic", camera, duration, aspect_ratio: ratio,
        source_image_url: source, motion_intensity: intensity,
      });
      setVideo(data.outputs[0]);
      toast.success("Animation ready");
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-7xl mx-auto grid lg:grid-cols-[380px_1fr] gap-6" data-testid="animate-image-page">
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-3xl font-bold">Animate Image</h1>
          <p className="text-zinc-500 text-sm mt-1">Bring stills to life · 10 credits (8s) / 15 credits (10s)</p>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Source image URL</label>
          <Input data-testid="source-image" value={source} onChange={(e) => setSource(e.target.value)}
            placeholder="Paste image URL from Create Image or elsewhere"
            className="mt-2 bg-[#121214] border-white/10" />
          {source && <img src={source} className="mt-3 rounded-lg border border-white/10 max-h-48 object-cover w-full" alt="" />}
        </div>

        <div>
          <PromptTemplates
  onSelect={(value) => setPrompt(value)}
/>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Motion prompt</label>
          <Textarea data-testid="motion-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)}
            rows={3} placeholder="Gentle wind moves the leaves, lanterns sway softly…"
            className="mt-2 bg-[#121214] border-white/10" />
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Camera</label>
          <div className="flex flex-wrap gap-2">
            {CAMERAS.map((c) => (
              <button key={c} data-testid={`cam-${c.replace(/\s/g, "-")}`} onClick={() => setCamera(c)}
                className={`text-xs px-3 py-1.5 rounded-lg border ${camera === c ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{c}</button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Intensity</label>
          <div className="flex gap-2">
            {["low", "medium", "high"].map((i) => (
              <button key={i} data-testid={`intensity-${i}`} onClick={() => setIntensity(i)}
                className={`text-xs px-4 py-2 rounded-lg border capitalize ${intensity === i ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{i}</button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Duration</label>
          <div className="flex gap-2">
            {[8, 10].map((d) => (
              <button key={d} data-testid={`dur-${d}`} onClick={() => setDuration(d)}
                className={`text-xs px-4 py-2 rounded-lg border font-mono ${duration === d ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{d}s</button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Aspect ratio</label>
          <div className="flex gap-2">
            {["16:9", "9:16", "1:1"].map((r) => (
              <button key={r} data-testid={`ar-${r}`} onClick={() => setRatio(r)}
                className={`text-xs px-4 py-2 rounded-lg border font-mono ${ratio === r ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{r}</button>
            ))}
          </div>
        </div>

       <CreditInfo
  balance={user?.credits ?? 0}
  cost={cost}
  loading={loading}
  actionLabel="Animate Image"
  onAction={generate}
/>
      </div>

      <div className="rounded-xl border border-white/[0.08] bg-[#121214] p-6 min-h-[400px]" data-testid="video-preview">
        <GenerationStats
  images={0}
  videos={video ? 1 : 0}
  creditsUsed={video ? cost : 0}
  runs={video ? 1 : 0}
/>

<GenerationQueue
  items={queue}
/>

<GalleryToolbar
  query={gallerySearch}
  onQueryChange={setGallerySearch}
  view={galleryView}
  onViewChange={setGalleryView}
  onDownloadAll={() => {}}
/>
        <h2 className="font-display text-xl font-semibold mb-4">Preview</h2>
        {loading && <div className="aspect-video bg-white/5 rounded-lg animate-pulse grid place-items-center text-zinc-500">Rendering…</div>}
        {!loading && !video && <div className="text-zinc-500 text-sm">Your animation will appear here.</div>}
        {!loading && video && (
          <video src={video.url} controls className="w-full rounded-lg border border-white/10" />
        )}
      </div>
    </div>
  );
}
