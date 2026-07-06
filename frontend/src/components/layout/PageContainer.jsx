
import React from "react";
import { cn } from "@/lib/utils";

export default function PageContainer({
  children,
  className,
  fluid = false,
}) {
  return (
    <main
      className={cn(
        "w-full min-h-screen py-8",
        fluid
          ? "px-6 lg:px-10"
          : "mx-auto max-w-7xl px-6 lg:px-10",
        className
      )}
    >
      {children}
    </main>
  );
}
