"use client";

import { ChevronLeft, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";
import { useGuardedNavigate } from "@/lib/navigation";
import { useT } from "@/lib/i18n/provider";
import { usePersistentBool } from "@/lib/use-persistent-bool";
import { NodePalette } from "./node-palette";
import { useAddNode } from "./use-add-node";

/** Barra lateral recolhível no estilo "source list" do macOS. */
export function EditorSidebar() {
  const t = useT();
  const { go } = useGuardedNavigate();
  const add = useAddNode();
  const [collapsed, setCollapsed] = usePersistentBool("c7n.editor.sidebar", () => window.innerWidth < 1024);

  if (collapsed) {
    return (
      <aside className="glass z-10 flex w-14 shrink-0 flex-col items-center gap-1 py-3 shadow-[0.5px_0_0_var(--border)]">
        <Tip label={t("editor.back")} side="right">
          <Button variant="ghost" size="icon" onClick={() => go("/workflows")} aria-label={t("editor.back")}>
            <ChevronLeft />
          </Button>
        </Tip>
        <Tip label={t("palette.title")} side="right">
          <Button variant="ghost" size="icon" onClick={() => setCollapsed(false)} aria-label={t("palette.title")}>
            <Plus />
          </Button>
        </Tip>
        <Tip label={t("sidebar.expand")} side="right">
          <Button variant="ghost" size="icon" className="mt-auto" onClick={() => setCollapsed(false)} aria-label={t("sidebar.expand")}>
            <PanelLeftOpen />
          </Button>
        </Tip>
      </aside>
    );
  }

  return (
    <aside className="glass z-10 flex w-[272px] shrink-0 flex-col px-3 pb-3 pt-3 shadow-[0.5px_0_0_var(--border)]">
      <div className="mb-3 flex items-center justify-between pl-1.5">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{t("palette.title")}</h2>
        <Tip label={t("sidebar.collapse")}>
          <Button variant="ghost" size="icon-sm" onClick={() => setCollapsed(true)} aria-label={t("sidebar.collapse")}>
            <PanelLeftClose />
          </Button>
        </Tip>
      </div>
      <NodePalette draggable onPick={(type) => add(type)} />
      <p className="px-1.5 pt-3 text-[12px] leading-snug text-muted-foreground">{t("palette.hint")}</p>
    </aside>
  );
}
