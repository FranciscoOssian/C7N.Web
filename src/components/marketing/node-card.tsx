"use client";

import { Box, Braces, Check, Clock, GitBranch, Globe, Play, Square, TriangleAlert, type LucideIcon } from "lucide-react";

export type NodeKind = "trigger" | "http" | "set" | "if" | "other";
export type NodeStatus = "idle" | "pending" | "running" | "completed" | "failed" | "cancelled";

/** Identidade visual por tipo: mesma tabela do editor (src/lib/node-meta.ts), repetida aqui para manter a landing isolada do app. */
export const KIND: Record<NodeKind, { icon: LucideIcon; color: string }> = {
  trigger: { icon: Play, color: "var(--node-trigger)" },
  http: { icon: Globe, color: "var(--node-http)" },
  set: { icon: Braces, color: "var(--node-set)" },
  if: { icon: GitBranch, color: "var(--node-if)" },
  other: { icon: Box, color: "var(--node-other)" },
};

export function tileBackground(color: string) {
  return `linear-gradient(180deg, color-mix(in oklab, ${color} 80%, white), ${color})`;
}

export function IconTile({ kind, size = "md", children }: { kind: NodeKind; size?: "sm" | "md"; children?: React.ReactNode }) {
  const { icon: Icon, color } = KIND[kind];
  return (
    <span className="m-tile" data-size={size} style={{ background: tileBackground(color) }}>
      <Icon className={size === "sm" ? "size-4" : "size-[18px]"} strokeWidth={2.2} />
      {children}
    </span>
  );
}

const BADGE: Record<Exclude<NodeStatus, "idle">, { bg: string; icon: React.ReactNode }> = {
  pending: { bg: "var(--muted-foreground)", icon: <Clock className="size-2.5" strokeWidth={3} /> },
  running: { bg: "var(--primary)", icon: <span className="m-spin" /> },
  completed: { bg: "var(--success)", icon: <Check className="size-2.5" strokeWidth={3.4} /> },
  failed: { bg: "var(--destructive)", icon: <TriangleAlert className="size-2.5" strokeWidth={3} /> },
  cancelled: { bg: "color-mix(in oklab, var(--foreground) 75%, transparent)", icon: <Square className="size-2 fill-current" strokeWidth={0} /> },
};

/** Selo de status no canto do ícone (o mesmo vocabulário visual dos nós do editor). */
export function StatusBadge({ status }: { status: NodeStatus }) {
  if (status === "idle") return null;
  const b = BADGE[status];
  return (
    <span key={status} className="m-badge" style={{ background: b.bg }}>
      {b.icon}
    </span>
  );
}

/** Selo solto (sem posicionamento absoluto), para legendas. */
export function StatusDot({ status }: { status: Exclude<NodeStatus, "idle"> }) {
  const b = BADGE[status];
  return (
    <span className="inline-grid size-[18px] place-items-center rounded-full text-white" style={{ background: b.bg }}>
      {b.icon}
    </span>
  );
}

export interface NodeCardProps {
  kind: NodeKind;
  title: string;
  summary?: string;
  status?: NodeStatus;
  selected?: boolean;
  size?: "sm" | "md";
  flash?: "warn";
  onSelect?: () => void;
  footer?: React.ReactNode;
  play?: { onPlay: () => void; label: string; disabled?: boolean };
  label?: string;
  padRight?: number;
  wrap?: boolean;
  compact?: boolean;
}

export function NodeCard({ kind, title, summary, status = "idle", selected, size = "md", flash, onSelect, footer, play, label, padRight, wrap, compact }: NodeCardProps) {
  const shape = kind === "trigger" ? "trigger" : kind === "if" ? "if" : "plain";
  return (
    <div className="relative h-full w-full">
      <button
        type="button"
        className="m-node"
        data-shape={shape}
        data-status={status}
        data-selected={selected ? "true" : "false"}
        data-flash={flash}
        data-compact={compact ? "true" : "false"}
        aria-pressed={onSelect ? !!selected : undefined}
        aria-label={label ?? title}
        onClick={onSelect}
        style={{ cursor: onSelect ? "pointer" : "default", paddingRight: play ? 52 : padRight }}
      >
        <IconTile kind={kind} size={size}>
          <StatusBadge status={status} />
        </IconTile>
        <span className="min-w-0 flex-1">
          <span className={`block ${wrap ? "leading-tight" : "truncate"} font-semibold tracking-[-0.012em] ${compact ? "text-[12.5px]" : size === "sm" ? "text-[13px]" : "text-[14px]"}`}>{title}</span>
          {summary && <span className="block truncate text-[12px] text-muted-foreground">{summary}</span>}
          {footer}
        </span>
      </button>
      {play && (
        <button
          type="button"
          onClick={play.onPlay}
          disabled={play.disabled}
          aria-label={play.label}
          title={play.label}
          className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_2px_8px_-2px_color-mix(in_oklab,var(--primary)_70%,transparent)] transition-transform active:scale-95 disabled:opacity-40"
        >
          <Play className="size-3.5 translate-x-px fill-current" strokeWidth={0} />
        </button>
      )}
    </div>
  );
}
