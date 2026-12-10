"use client";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getNodeUi } from "@/lib/node-meta";
import { useT } from "@/lib/i18n/provider";
import { useUiStore } from "@/stores/ui";
import { NodePalette } from "./node-palette";
import { useAddNode } from "./use-add-node";

/** Estilo Spotlight: digite, ↑↓ e Enter. Abre pelo "+", pela tecla N, por duplo clique no canvas ou soltando uma conexão no vazio. */
export function QuickAddDialog() {
  const t = useT();
  const req = useUiStore((s) => s.quickAdd);
  const close = useUiStore((s) => s.closeQuickAdd);
  const add = useAddNode();
  const connecting = !!req?.sourceNodeId;

  return (
    <Dialog open={!!req} onOpenChange={(o) => !o && close()}>
      <DialogContent
        showClose={false}
        className="top-[14%] flex w-[min(620px,calc(100vw-2rem))] max-w-none -translate-y-0 flex-col gap-0 overflow-hidden rounded-[20px] p-0 sm:max-w-none"
      >
        <DialogTitle className="sr-only">{t("quickAdd.title")}</DialogTitle>
        <DialogDescription className="sr-only">{connecting ? t("quickAdd.connecting") : t("quickAdd.description")}</DialogDescription>
        {req && (
          <NodePalette
            variant="spotlight"
            autoFocus
            filter={connecting ? (d) => getNodeUi(d.type).hasInput : undefined}
            onPick={(type) => {
              add(type, {
                position: req.position,
                connectFrom: req.sourceNodeId ? { nodeId: req.sourceNodeId, handle: req.sourceHandle ?? "main" } : undefined,
              });
              close();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
