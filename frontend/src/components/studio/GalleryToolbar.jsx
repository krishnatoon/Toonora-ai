import { Download, Grid2X2, List, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function GalleryToolbar({
  query = "",
  onQueryChange,
  view = "grid",
  onViewChange,
  onDownloadAll,
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <Input
          value={query}
          onChange={(event) => onQueryChange?.(event.target.value)}
          placeholder="Search results..."
          className="pl-10"
        />
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant={view === "grid" ? "gradient" : "glass"}
          size="icon"
          onClick={() => onViewChange?.("grid")}
        >
          <Grid2X2 className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant={view === "list" ? "gradient" : "glass"}
          size="icon"
          onClick={() => onViewChange?.("list")}
        >
          <List className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="glass"
          onClick={onDownloadAll}
        >
          <Download className="h-4 w-4" />
          Download All
        </Button>
      </div>
    </div>
  );
}
