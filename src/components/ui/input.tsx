import * as React from "react";
import { cn } from "@/lib/utils";

/** Campos "preenchidos" (sem contorno), como nos controles do iOS/macOS. */
const field =
  "w-full min-w-0 rounded-[10px] bg-input px-3 text-[14px] outline-none transition-[background-color,box-shadow] placeholder:text-muted-foreground/80 focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(field, "h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(field, "min-h-20 py-2 font-mono text-[12.5px] leading-relaxed", className)} {...props} />;
}

export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn(field, "h-9 pr-8", className)} {...props} />;
}
