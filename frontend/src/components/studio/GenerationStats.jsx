import { ImageIcon, Video, Coins, Activity } from "lucide-react";

const stats = [
  { label: "Images", key: "images", icon: ImageIcon },
  { label: "Videos", key: "videos", icon: Video },
  { label: "Credits Used", key: "creditsUsed", icon: Coins },
  { label: "Runs", key: "runs", icon: Activity },
];

export default function GenerationStats({
  images = 0,
  videos = 0,
  creditsUsed = 0,
  runs = 0,
}) {
  const values = { images, videos, creditsUsed, runs };

  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map(({ label, key, icon: Icon }) => (
        <div
          key={key}
          className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.18em] text-zinc-500">
              {label}
            </span>
            <Icon className="h-4 w-4 text-violet-400" />
          </div>

          <div className="font-display text-2xl font-bold text-white">
            {values[key]}
          </div>
        </div>
      ))}
    </div>
  );
}
