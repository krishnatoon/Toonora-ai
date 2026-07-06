import { Sparkles } from "lucide-react";

const templates = [
  {
    title: "Pixar Style",
    prompt:
      "A charming 3D animated scene with expressive characters, soft cinematic lighting, vibrant colors, detailed environment, emotional storytelling, Pixar-inspired family-friendly style.",
  },
  {
    title: "Anime Cinematic",
    prompt:
      "A cinematic anime scene with dramatic lighting, detailed background, expressive character emotion, dynamic composition, soft glow, high-quality animation style.",
  },
  {
    title: "Fantasy World",
    prompt:
      "A magical fantasy world with glowing forests, floating lights, ancient architecture, cinematic atmosphere, rich colors, and epic storytelling composition.",
  },
  {
    title: "Kids Story",
    prompt:
      "A bright and colorful children’s story scene with cute characters, simple joyful expressions, playful environment, warm lighting, and family-friendly animated style.",
  },
];

export default function PromptTemplates({ onSelect }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-violet-400" />
        <h3 className="font-display text-lg font-bold">Prompt Templates</h3>
      </div>

      <div className="grid gap-2">
        {templates.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={() => onSelect?.(item.prompt)}
            className="rounded-xl border border-white/10 bg-zinc-900/60 p-3 text-left transition-all hover:border-violet-500/50 hover:bg-violet-500/10"
          >
            <div className="text-sm font-semibold text-white">{item.title}</div>
            <div className="mt-1 line-clamp-2 text-xs text-zinc-400">
              {item.prompt}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
