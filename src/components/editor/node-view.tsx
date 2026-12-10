"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Check, Copy, Loader2, Play, Plus, SlidersHorizontal, Square, Trash2, TriangleAlert } from "lucide-react";
import { Tip } from "@/components/ui/tooltip";
import { useNodeCatalog } from "@/lib/api/hooks";
import { DEFAULT_EXECUTION_POLICY, MAIN, type C7NNode } from "@/lib/graph-types";
import { useT } from "@/lib/i18n/provider";
import { getNodeUi, summarizeNode } from "@/lib/node-meta";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";
import { selectIsRunning, useExecutionStore } from "@/stores/execution";
import { useUiStore } from "@/stores/ui";
import { NodeIconTile } from "./node-palette";
import { useWorkflowActions } from "./use-workflow-actions";

const SEP = "\u0001";

function C7NNodeViewImpl({ id, data, selected }: NodeProps<C7NNode>) {
  const t = useT();
  const ui = getNodeUi(data.nodeType);
  const catalog = useNodeCatalog().data;
  const outputs = catalog?.find((d) => d.type === data.nodeType)?.outputs ?? [MAIN];
  const exec = useExecutionStore((s) => s.nodes[id]);
  const running = useExecutionStore(selectIsRunning);
  const cancelling = useExecutionStore((s) => s.cancelling);
  const hasExecutionId = useExecutionStore((s) => !!s.executionId);
  const connected = new Set(
    useEditorStore((s) =>
      s.edges
        .filter((e) => e.source === id)
        .map((e) => e.sourceHandle ?? MAIN)
        .join(SEP),
    ).split(SEP),
  );
  const { execute, cancel } = useWorkflowActions();

  const isTrigger = data.nodeType === "ManualTriggerNode";
  const status = exec?.status;
  const multi = outputs.length > 1;
  const summary = summarizeNode(data.nodeType, data.parameters, {
    manual: t("node.manualStart"),
    keys: (n) => t("node.keys", { count: n }),
  });

  const shape = isTrigger
    ? "rounded-l-[40px] rounded-r-[18px] pl-3"
    : data.nodeType === "IfNode"
      ? "rounded-l-[18px] rounded-r-[34px]"
      : "rounded-[18px]";

  const ring =
    selected
      ? "ring-2 ring-ring"
      : status === "Failed"
        ? "ring-2 ring-destructive/70"
        : status === "Running"
          ? "ring-2 ring-running/60"
          : status === "Completed"
            ? "ring-1 ring-success/50"
            : status === "Cancelled"
              ? "ring-1 ring-foreground/20"
              : "";

  return (
    <div className="group relative w-[252px]">
      {/*
        Toolbar flutuante. O `pb-2` faz parte da área de hover do nó (sem vão entre toolbar e card),
        então o mouse pode subir até ela sem que ela suma.
      */}
      <div
        data-toolbar
        className={cn(
          "nodrag nopan pointer-events-none absolute bottom-full right-1 z-10 pb-2 opacity-0 transition-opacity duration-150",
          "group-hover:pointer-events-auto group-hover:opacity-100",
          selected && "pointer-events-auto opacity-100",
        )}
      >
        <div className="glass flex items-center gap-0.5 rounded-full p-1 shadow-[var(--shadow-float)]">
          <ToolbarButton label={t("node.edit")} onClick={() => useUiStore.getState().openInspector(id)}>
            <SlidersHorizontal />
          </ToolbarButton>
          <ToolbarButton label={t("node.duplicate")} onClick={() => useEditorStore.getState().duplicateNodes([id])}>
            <Copy />
          </ToolbarButton>
          <ToolbarButton label={t("common.delete")} danger onClick={() => useEditorStore.getState().deleteNodes([id])}>
            <Trash2 />
          </ToolbarButton>
        </div>
      </div>

      <div
        className={cn(
          "relative flex items-center gap-3 bg-card py-3 pl-3 pr-3.5 shadow-[var(--shadow-card)] transition-[box-shadow] duration-200",
          "hover:shadow-[var(--shadow-card-hover)]",
          shape,
          ring,
          status === "Running" && "c7n-node-running",
        )}
        style={{ minHeight: Math.max(72, 44 + outputs.length * 28) }}
      >
        {ui.hasInput && <Handle type="target" position={Position.Left} id={MAIN} />}

        {/* status como selo no canto do ícone (como a notificação de um app do iOS) */}
        <div className="relative shrink-0">
          <NodeIconTile type={data.nodeType} className="size-10 rounded-[12px]" />
          <StatusMark status={status} error={exec?.error} label={status ? t(`status.${status}` as never) : ""} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold leading-tight tracking-[-0.012em]">{data.name}</div>
          {summary && <div className="mt-0.5 truncate text-[12px] leading-snug text-muted-foreground">{summary}</div>}
          {data.executionPolicy && data.executionPolicy !== DEFAULT_EXECUTION_POLICY && (
            <span className="mt-1 inline-block rounded-full bg-muted px-1.5 py-px text-[10.5px] font-medium text-muted-foreground">
              {data.executionPolicy}
            </span>
          )}
          {status === "Failed" && exec?.error && (
            <div className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-destructive">{exec.error}</div>
          )}
        </div>

        {isTrigger && (
          <button
            type="button"
            onClick={() => void (running ? cancel() : execute())}
            disabled={running && (!hasExecutionId || cancelling)}
            title={
              running
                ? !hasExecutionId
                  ? t("run.running")
                  : cancelling
                    ? t("run.cancelling")
                    : t("run.cancel")
                : t("run.execute")
            }
            aria-label={
              running
                ? !hasExecutionId
                  ? t("run.running")
                  : cancelling
                    ? t("run.cancelling")
                    : t("run.cancel")
                : t("run.execute")
            }
            className={cn(
              "nodrag nopan flex size-8 shrink-0 items-center justify-center rounded-full shadow-sm transition-[transform,opacity,background-color,color] duration-150 hover:opacity-90 active:scale-90 disabled:opacity-40",
              running && hasExecutionId ? "bg-secondary text-foreground" : "bg-primary text-primary-foreground",
              multi && "mr-5",
            )}
          >
            {running ? (
              !hasExecutionId || cancelling ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Square className="size-3 fill-current" />
              )
            ) : (
              <Play className="size-3.5 translate-x-px fill-current" />
            )}
          </button>
        )}

        {outputs.map((o, i) => {
          const top = `${((i + 1) / (outputs.length + 1)) * 100}%`;
          return (
            <div key={o}>
              <Handle type="source" position={Position.Right} id={o} style={{ top }} />
              {multi && (
                <span
                  className="pointer-events-none absolute right-4 -translate-y-1/2 text-[10.5px] font-medium text-muted-foreground"
                  style={{ top }}
                >
                  {o}
                </span>
              )}
              {/* "+" fica DEPOIS da área clicável da bolinha, para nunca cobri-la */}
              {!connected.has(o) && (
                <div className="pointer-events-none absolute left-full ml-5 flex -translate-y-1/2 items-center" style={{ top }}>
                  <span className="absolute right-full h-px w-3.5 bg-edge-line" />
                  <button
                    type="button"
                    title={t("node.addNext")}
                    aria-label={t("node.addNext")}
                    onClick={() => useUiStore.getState().openQuickAdd({ sourceNodeId: id, sourceHandle: o })}
                    className="nodrag nopan pointer-events-auto flex size-6 items-center justify-center rounded-full bg-card text-muted-foreground shadow-[var(--shadow-card)] transition-[transform,color] duration-150 hover:scale-110 hover:text-primary"
                  >
                    <Plus className="size-3.5" strokeWidth={2.5} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ToolbarButton({
  label,
  danger,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tip label={label} side="top">
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className={cn(
          "flex size-7 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-accent [&_svg]:size-3.5",
          danger ? "hover:text-destructive" : "hover:text-foreground",
        )}
      >
        {children}
      </button>
    </Tip>
  );
}

function StatusMark({ status, error, label }: { status?: string; error?: string | null; label: string }) {
  if (!status) return null;
  const base = "absolute -bottom-1.5 -right-1.5 flex size-[18px] items-center justify-center rounded-full ring-2 ring-card animate-[c7n-pop_220ms_var(--ease-spring)]";
  if (status === "Running")
    return (
      <span className={cn(base, "bg-running text-white")} title={label}>
        <Loader2 className="size-3 animate-spin" strokeWidth={3} />
      </span>
    );
  if (status === "Completed")
    return (
      <span className={cn(base, "bg-success text-white")} title={label}>
        <Check className="size-3" strokeWidth={3.5} />
      </span>
    );
  if (status === "Failed")
    return (
      <span className={cn(base, "bg-destructive text-white")} title={error || label}>
        <TriangleAlert className="size-2.5" strokeWidth={3} />
      </span>
    );
  if (status === "Cancelled")
    return (
      <span className={cn(base, "bg-foreground/75 text-background")} title={label}>
        <Square className="size-2 fill-current" />
      </span>
    );
  return <span className={cn(base, "bg-card text-muted-foreground")} title={label} />;
}

export const C7NNodeView = memo(C7NNodeViewImpl);
