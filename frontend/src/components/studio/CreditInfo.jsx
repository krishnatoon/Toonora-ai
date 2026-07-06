import { CreditCard, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CreditInfo({
  balance = 0,
  cost = 0,
  actionLabel = "Generate",
  loading = false,
  onAction,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="mb-4 flex items-center gap-2">
        <CreditCard className="h-4 w-4 text-amber-400" />
        <h3 className="font-display text-lg font-bold">Credits</h3>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-xl bg-zinc-900/70 px-4 py-3">
          <span className="text-sm text-zinc-400">Balance</span>
          <span className="font-mono text-lg font-bold text-white">
            {balance}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-zinc-900/70 px-4 py-3">
          <span className="text-sm text-zinc-400">Estimated Cost</span>
          <span className="font-mono text-lg font-bold text-amber-400">
            {cost}
          </span>
        </div>

        <Button
          type="button"
          variant="gradient"
          className="w-full"
          disabled={loading}
          onClick={onAction}
        >
          <Sparkles className="h-4 w-4" />
          {loading ? "Processing..." : actionLabel}
        </Button>
      </div>
    </div>
  );
}
