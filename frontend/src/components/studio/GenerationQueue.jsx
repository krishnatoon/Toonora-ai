import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";

const statusConfig = {
  queued: {
    label: "Queued",
    icon: Clock,
    className: "text-zinc-400",
  },
  processing: {
    label: "Processing",
    icon: Loader2,
    className: "text-violet-400",
    spin: true,
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    className: "text-emerald-400",
  },
  failed: {
    label: "Failed",
    icon: XCircle,
    className: "text-red-400",
  },
};

export default function GenerationQueue({
  items = [],
}) {
  if (!items.length) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <h3 className="font-display text-lg font-bold">Generation Queue</h3>
        <p className="mt-2 text-sm text-zinc-500">
          No active generations yet.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <h3 className="mb-4 font-display text-lg font-bold">Generation Queue</h3>

      <div className="space-y-3">
        {items.map((item) => {
          const config = statusConfig[item.status] || statusConfig.queued;
          const Icon = config.icon;

          return (
            <div
              key={item.id}
              className="rounded-xl border border-white/10 bg-zinc-900/70 p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">
                    {item.title || "Generation"}
                  </div>
                  <div className="mt-1 text-xs text-zinc-500">
                    {item.description || "AI generation task"}
                  </div>
                </div>

                <div className={`flex items-center gap-1 text-xs ${config.className}`}>
                  <Icon className={`h-4 w-4 ${config.spin ? "animate-spin" : ""}`} />
                  {config.label}
                </div>
              </div>

              {typeof item.progress === "number" && (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
