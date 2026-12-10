"use client";

import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";
import type { C7NEdge } from "@/lib/graph-types";
import { cn } from "@/lib/utils";
import { useExecutionStore } from "@/stores/execution";

/** Curva Bézier neutra; só anima enquanto há "token" em trânsito (nunca verde/vermelha: vermelho = erro). */
export function C7NEdgeView({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
}: EdgeProps<C7NEdge>) {
  const srcStatus = useExecutionStore((s) => s.nodes[source]?.status);
  const tgtStatus = useExecutionStore((s) => s.nodes[target]?.status);
  const active = tgtStatus === "Running" || (srcStatus === "Completed" && tgtStatus === "Ready");
  const traversed =
    srcStatus === "Completed" &&
    (tgtStatus === "Running" || tgtStatus === "Completed" || tgtStatus === "Failed" || tgtStatus === "Cancelled");

  const [path] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });

  return (
    <BaseEdge
      id={id}
      path={path}
      interactionWidth={28}
      className={cn("c7n-edge", traversed && "c7n-edge-traversed", active && "c7n-edge-active")}
    />
  );
}
