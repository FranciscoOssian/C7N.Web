import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap", {
  variants: {
    variant: {
      default: "bg-secondary text-secondary-foreground",
      outline: "bg-muted text-muted-foreground",
      warning: "bg-warning/20 text-foreground",
      success: "bg-success/15 text-[color-mix(in_oklab,var(--success)_75%,var(--foreground))]",
      destructive: "bg-destructive/12 text-destructive",
      running: "bg-running/12 text-running",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
