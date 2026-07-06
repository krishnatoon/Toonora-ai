import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          // Base
          "flex w-full h-11 rounded-xl",

          // Glass UI
          "border border-white/10 bg-zinc-900/70 backdrop-blur-sm",

          // Typography
          "px-4 py-2 text-sm text-white",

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

          // File Input
          "file:border-0",
          "file:bg-transparent",
          "file:text-sm",
          "file:font-medium",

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

Input.displayName = "Input";

export { Input };
