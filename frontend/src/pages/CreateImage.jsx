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
<PromptTemplates
  onSelect={(value) => setPrompt(value)}
/>
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Sparkles, Download, RefreshCw, Loader2 } from "lucide-react";

const STYLES = ["3D cartoon", "kids animation", "anime", "realistic cinematic", "watercolor", "fantasy", "digital art"];
const RATIOS = ["1:1", "9:16", "16:9"];

export default function CreateImage() {
  const [prompt, setPrompt] = useState("");
  const [neg, setNeg] = useState("");
  const [style, setStyle] = useState("realistic cinematic");
  const [ratio, setRatio] = useState("1:1");
  const [count, setCount] = useState(1);
  const [quality, setQuality] = useState("standard");
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(false);
  const [enhLoading, setEnhLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [gallerySearch, setGallerySearch] = useState("");
const [galleryView, setGalleryView] = useState("grid");

const queue = loading
  ? [
      {
        id: "current",
        title: "Generating Images",
        description: "AI is creating your images...",
        status: "processing",
        progress: 65,
      },
    ]
  : [];

  const isI2I = !!source;
  const perImg = isI2I ? 2 : 0;
  const cost = perImg * count;

  const enhance = async () => {
    if (!prompt) return;
    setEnhLoading(true);
    try {
      const { data } = await api.post("/llm/enhance", { prompt, target: "image" });
      setPrompt(data.enhanced);
      toast.success("Prompt enhanced");
    } catch (e) { toast.error(e?.response?.data?.detail || "Enhance failed"); }
    finally { setEnhLoading(false); }
  };

  const generate = async () => {
    if (!prompt) return toast.error("Enter a prompt");
    setLoading(true);
    try {
      const { data } = await api.post("/generate/image", {
        prompt, negative_prompt: neg, style, aspect_ratio: ratio, count, quality,
        source_image_url: source || null,
      });
      setResults(data.outputs);
      toast.success(`Generated ${data.outputs.length} image(s)`);
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-7xl mx-auto grid lg:grid-cols-[380px_1fr] gap-6" data-testid="create-image-page">
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-3xl font-bold">Create Image</h1>
          <p className="text-zinc-500 text-sm mt-1">Text-to-image · Free · Image-to-image · 2 credits/image</p>
        </div>

        <div className="space-y-3">
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Prompt</label>
          <Textarea data-testid="prompt-input" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5}
            placeholder="A moonlit village where paper lanterns float above cobblestone streets, cinematic, dreamy…"
            className="bg-[#121214] border-white/10 focus-visible:ring-[#FA5252]" />
          <Button variant="outline" size="sm" onClick={enhance} disabled={enhLoading} data-testid="enhance-btn"
            className="bg-transparent border-white/10 hover:bg-white/5">
            {enhLoading ? <Loader2 className="animate-spin mr-1" size={14} /> : <Sparkles size={14} className="mr-1 text-[#FBBF24]" />} Enhance
          </Button>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Negative prompt</label>
          <Input data-testid="neg-input" value={neg} onChange={(e) => setNeg(e.target.value)} placeholder="blurry, distorted"
            className="mt-2 bg-[#121214] border-white/10" />
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Style</label>
          <div className="flex flex-wrap gap-2">
            {STYLES.map((s) => (
              <button key={s} data-testid={`style-${s.replace(/\s/g, "-")}`} onClick={() => setStyle(s)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${style === s ? "border-[#FA5252] bg-[#FA5252]/10 text-white" : "border-white/10 text-zinc-400 hover:text-white hover:border-white/20"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Aspect ratio</label>
          <div className="flex gap-2">
            {RATIOS.map((r) => (
              <button key={r} data-testid={`ratio-${r}`} onClick={() => setRatio(r)}
                className={`text-xs px-4 py-2 rounded-lg border font-mono ${ratio === r ? "border-[#FA5252] bg-[#FA5252]/10 text-white" : "border-white/10 text-zinc-400 hover:border-white/20"}`}>
                {r}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Count</label>
          <div className="flex gap-2">
            {[1, 2, 4].map((n) => (
              <button key={n} data-testid={`count-${n}`} onClick={() => setCount(n)}
                className={`text-xs px-4 py-2 rounded-lg border ${count === n ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{n}</button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500 mb-2 block">Quality</label>
          <div className="flex gap-2">
            {["standard", "high"].map((q) => (
              <button key={q} data-testid={`quality-${q}`} onClick={() => setQuality(q)}
                className={`text-xs px-4 py-2 rounded-lg border capitalize ${quality === q ? "border-[#FA5252] bg-[#FA5252]/10" : "border-white/10 text-zinc-400"}`}>{q}</button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Source image (optional, i2i)</label>
          <Input data-testid="source-url" value={source} onChange={(e) => setSource(e.target.value)} placeholder="https://…"
            className="mt-2 bg-[#121214] border-white/10" />
        </div>

        <CreditInfo
  balance={250}
  cost={cost}
  loading={loading}
  actionLabel="Generate Images"
  onAction={generate}
/>
          <div><div className="text-xs uppercase tracking-[0.2em] text-zinc-500">Cost</div>
            <div className="font-display text-2xl font-bold text-[#FBBF24]">{cost} credits</div></div>
          <Button data-testid="generate-btn" onClick={generate} disabled={loading} className="bg-[#FA5252] hover:bg-[#E03131] text-white rounded-lg px-6">
            {loading ? <Loader2 className="animate-spin mr-2" size={14} /> : null} Generate
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-white/[0.08] bg-[#121214] p-6 min-h-[400px]" data-testid="results-gallery">
    <GalleryToolbar
  query={gallerySearch}
  onQueryChange={setGallerySearch}
  view={galleryView}
  onViewChange={setGalleryView}
  onDownloadAll={() => {}}
/>
        <h2 className="font-display text-xl font-semibold mb-4">Results</h2>
        {loading && (
          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: count }).map((_, i) => (
              <div key={i} className="aspect-square bg-white/5 rounded-lg animate-pulse" />
            ))}
          </div>
        )}
  <GenerationStats
  images={results.length}
  videos={0}
  creditsUsed={cost}
  runs={results.length}
/>
  <GenerationQueue
  items={queue}
/>
        {!loading && results.length === 0 && (
          <div className="text-zinc-500 text-sm">Your generations will appear here.</div>
        )}
        {!loading && results.length > 0 && (
          <div className={`grid gap-4 ${results.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {results.map((r) => (
              <div key={r.id} className="rounded-lg overflow-hidden border border-white/10 group relative">
                <img src={r.url} alt="" className="w-full aspect-square object-cover" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <a href={r.url} download target="_blank" rel="noreferrer" data-testid={`download-${r.id}`}
                    className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm flex items-center gap-1"><Download size={14} /> Download</a>
                  <button onClick={generate} data-testid={`regen-${r.id}`}
                    className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm flex items-center gap-1"><RefreshCw size={14} /> Regen</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}    


