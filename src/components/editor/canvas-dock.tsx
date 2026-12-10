"use client";

import { Panel, useReactFlow, useViewport } from "@xyflow/react";
import { LayoutGrid, Magnet, Maximize, Minus, Plus } from "lucide-react";
import { Tip } from "@/components/ui/tooltip";
import { useT } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";

const FIT = { padding: 0.25, maxZoom: 1, duration: 280 };

function DockButton({ label, onClick, active, disabled, children }: { label: string; onClick: () => void; active?: boolean; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Tip label={label} side="top">
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground disabled:opacity-35 [&_svg]:size-4",
          active && "bg-primary/12 text-primary hover:bg-primary/18",
        )}
      >
        {children}
      </button>
    </Tip>
  );
}

const Divider = () => <span className="mx-1 h-4 w-px bg-border" />;

/** Controles do canvas num "dock" flutuante de vidro, no canto inferior esquerdo. */
export function CanvasDock() {
  const t = useT();
  const rf = useReactFlow();
  const zoom = Math.round(useViewport().zoom * 100);
  const snap = useEditorStore((s) => s.snapToGrid);
  const count = useEditorStore((s) => s.nodes.length);

  return (
    <Panel position="bottom-left" className="!m-4">
      <div className="glass flex items-center rounded-full p-1 shadow-[var(--shadow-float)]">
        <DockButton label={t("canvas.zoomOut")} onClick={() => rf.zoomOut({ duration: 160 })}>
          <Minus />
        </DockButton>
        <button
          type="button"
          onClick={() => rf.zoomTo(1, { duration: 200 })}
          title="100%"
          className="w-11 rounded-full py-1 text-center text-[12px] font-medium tabular-nums text-muted-foreground hover:text-foreground"
        >
          {zoom}%
        </button>
        <DockButton label={t("canvas.zoomIn")} onClick={() => rf.zoomIn({ duration: 160 })}>
          <Plus />
        </DockButton>
        <Divider />
        <DockButton label={t("canvas.fit")} onClick={() => rf.fitView(FIT)}>
          <Maximize />
        </DockButton>
        <DockButton label={t("canvas.snap")} active={snap} onClick={() => useEditorStore.getState().toggleSnap()}>
          <Magnet />
        </DockButton>
        <Divider />
        <DockButton
          label={t("canvas.autoLayout")}
          disabled={count < 2}
          onClick={() => {
            useEditorStore.getState().autoLayoutAll();
            requestAnimationFrame(() => rf.fitView(FIT));
          }}
        >
          <LayoutGrid />
          <span className="hidden pr-1 sm:inline">{t("canvas.autoLayout")}</span>
        </DockButton>
      </div>
    </Panel>
  );
}
