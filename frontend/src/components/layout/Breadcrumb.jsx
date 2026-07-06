
import React from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Breadcrumb({
  items = [],
  className,
}) {
  return (
    <nav
      className={cn(
        "mb-6 flex items-center gap-2 text-sm text-zinc-500",
        className
      )}
    >
      {items.map((item, index) => (
        <React.Fragment key={item.label}>
          <span
            className={
              index === items.length - 1
                ? "font-medium text-white"
                : ""
            }
          >
            {item.label}
          </span>

          {index < items.length - 1 && (
            <ChevronRight className="h-4 w-4" />
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
