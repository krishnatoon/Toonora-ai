
import React from "react";
import { cn } from "@/lib/utils";

export default function PageHeader({
  title,
  description,
  actions,
  className,
}) {
  return (
    <header
      className={cn(
        "mb-8 flex flex-col gap-6 border-b border-white/10 pb-6 lg:flex-row lg:items-center lg:justify-between",
        className
      )}
    >
      <div>
        <h1 className="font-display text-4xl font-bold tracking-tight text-white">
          {title}
        </h1>

        {description && (
          <p className="mt-2 max-w-2xl text-zinc-400">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-3">
          {actions}
        </div>
      )}
    </header>
  );
}
