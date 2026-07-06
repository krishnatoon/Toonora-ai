
import React from "react";
import { cn } from "@/lib/utils";

export default function Section({
  children,
  className,
}) {
  return (
    <section
      className={cn(
        "mb-8 space-y-6",
        className
      )}
    >
      {children}
    </section>
  );
}
