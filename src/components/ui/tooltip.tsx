"use client";

import * as React from "react";
import * as Primitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

export const TooltipProvider = Primitive.Provider;

/** <Tip label="..."><Button/></Tip> */
export function Tip({
  label,
  children,
  side = "bottom",
  className,
}: {
  label: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}) {
  return (
    <Primitive.Root delayDuration={400}>
      <Primitive.Trigger asChild>{children}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          side={side}
          sideOffset={8}
          className={cn(
            "z-[60] max-w-xs rounded-lg bg-[#1d1d1f]/92 px-2.5 py-1.5 text-[12px] font-medium text-white shadow-lg backdrop-blur data-[state=delayed-open]:animate-[c7n-pop_140ms_var(--ease-spring)]",
            className,
          )}
        >
          {label}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
