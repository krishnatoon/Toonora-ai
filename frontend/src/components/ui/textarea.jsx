import * as React from "react";

import { cn } from "@/lib/utils";

const Textarea = React.forwardRef(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          // Layout
          "flex w-full min-h-[140px] rounded-2xl",

          // Glass effect
          "border border-white/10 bg-zinc-900/70 backdrop-blur-sm",

          // Typography
          "px-5 py-4 text-sm text-white",

          // Placeholder
          "placeholder:text-zinc-500",

          // Shadow
          "shadow-sm",

          // Animation
          "transition-all duration-300",

          // Hover
          "hover:border-zinc-600",

          // Focus
          "focus-visible:outline-none",
          "focus-visible:ring-2",
          "focus-visible:ring-violet-500/60",
          "focus-visible:border-violet-500",

          // Resize
          "resize-none",

          // Disabled
          "disabled:cursor-not-allowed",
          "disabled:opacity-50",

          className
        )}
        {...props}
      />
    );
  }
);

Textarea.displayName = "Textarea";

export { Textarea };
