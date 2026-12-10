"use client";

import { useEffect, useRef, useState } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, SearchX, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api/client";
import { queryKeys, useNodeCatalog } from "@/lib/api/hooks";
import { stopExecutionStream } from "@/lib/execution";
import { MAIN } from "@/lib/graph-types";
import { useT } from "@/lib/i18n/provider";
import { hashTopology, reconcilePositions } from "@/lib/layout";
import { getLayout, saveLayout } from "@/lib/layout-db";
import { useGuardedNavigate } from "@/lib/navigation";
import { errorMessage } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";
import { useExecutionStore } from "@/stores/execution";
import { useUiStore } from "@/stores/ui";
import { Canvas } from "./canvas";
import { HistoryDrawer } from "./history-drawer";
import { EditorSidebar } from "./editor-sidebar";
import { LeaveDialog, NoTriggerDialog, ShortcutsDialog } from "./editor-dialogs";
import { NodeInspector } from "./node-inspector";
import { QuickAddDialog } from "./quick-add-dialog";
import { Topbar } from "./topbar";
import { useEditorShortcuts } from "./use-editor-shortcuts";

export function EditorPage({ id }: { id: string }) {
  const t = useT();
  const { go } = useGuardedNavigate();
  const [ready, setReady] = useState(false);
  const initializedFor = useRef<string | null>(null);

  // Sempre busca o workflow atual do backend ao abrir (nada de cache velho sobrescrevendo edição local).
  const wf = useQuery({
    queryKey: queryKeys.workflow(id),
    queryFn: () => api.getWorkflow(id),
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
  const catalog = useNodeCatalog();

  useEffect(() => {
    const data = wf.data;
    if (!data || !catalog.data || initializedFor.current === id) return;
    let cancelled = false;

    (async () => {
      const stored = await getLayout(id);
      const nodeIds = data.nodes.map((n) => n.id);
      const edges = data.connections.map((c) => ({ source: c.sourceNodeId, target: c.targetNodeId }));
      // Preserva posições manuais; só posiciona nós novos (ou calcula tudo via Dagre se não há layout salvo).
      const positions = reconcilePositions(nodeIds, edges, stored?.positions);
      const topoHash = hashTopology(
        nodeIds,
        data.connections.map((c) => ({
          source: c.sourceNodeId,
          sourceHandle: c.sourceOutputId,
          target: c.targetNodeId,
          targetHandle: c.targetInputId || MAIN,
        })),
      );
      if (cancelled) return;

      useEditorStore.getState().init(data, positions);
      initializedFor.current = id;
      setReady(true);

      if (!stored || stored.topoHash !== topoHash) {
        await saveLayout({ workflowId: id, positions, topoHash, updatedAt: Date.now() });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [wf.data, catalog.data, id]);

  // Ao sair do editor (ou trocar de workflow): limpa stores e fecha o SSE.
  useEffect(
    () => () => {
      initializedFor.current = null;
      stopExecutionStream();
      useEditorStore.getState().reset();
      useExecutionStore.getState().clear();
      useUiStore.setState({ inspectorNodeId: null, quickAdd: null, pendingNav: null });
    },
    [id],
  );

  const failure = wf.error ?? catalog.error;
  if (failure) {
    const notFound = failure instanceof ApiError && failure.status === 404;
    return (
      <main className="grid h-dvh place-items-center p-6">
        <div className="max-w-sm text-center">
          {notFound ? <SearchX className="mx-auto mb-3 size-6 text-muted-foreground" /> : <WifiOff className="mx-auto mb-3 size-6 text-muted-foreground" />}
          <p className="font-medium">{notFound ? t("editor.notFound") : t("editor.loadFailed")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{errorMessage(failure)}</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="outline" onClick={() => go("/workflows")}>
              {t("editor.back")}
            </Button>
            {!notFound && (
              <Button
                onClick={() => {
                  void wf.refetch();
                  void catalog.refetch();
                }}
              >
                {t("common.retry")}
              </Button>
            )}
          </div>
        </div>
      </main>
    );
  }

  if (!ready) {
    return (
      <main className="grid h-dvh place-items-center text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" /> {t("common.loading")}
        </span>
      </main>
    );
  }

  return (
    <ReactFlowProvider>
      <EditorShell />
    </ReactFlowProvider>
  );
}

function EditorShell() {
  useEditorShortcuts();
  const dirty = useEditorStore((s) => s.dirty);

  // Fechar/recarregar a aba com alterações não salvas.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  return (
    <div className="flex h-dvh flex-col">
      <Topbar />
      <div className="flex min-h-0 flex-1">
        <EditorSidebar />
        <div className="relative min-w-0 flex-1">
          <Canvas />
        </div>
      </div>
      <NodeInspector />
      <QuickAddDialog />
      <ShortcutsDialog />
      <HistoryDrawer />
      <NoTriggerDialog />
      <LeaveDialog />
    </div>
  );
}
