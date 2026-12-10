"use client";

import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/hooks";
import type { NodeDefinition } from "@/lib/api/types";
import { clearExecution, cancelExecution, startExecution } from "@/lib/execution";
import { useT } from "@/lib/i18n/provider";
import { hashTopology } from "@/lib/layout";
import { saveLayout } from "@/lib/layout-db";
import { errorMessage } from "@/lib/utils";
import { graphSignature, graphToWorkflow } from "@/lib/workflow-io";
import { MAIN } from "@/lib/graph-types";
import { useEditorStore } from "@/stores/editor";
import { selectIsRunning, useExecutionStore } from "@/stores/execution";
import { useUiStore } from "@/stores/ui";

/** Ações de alto nível do editor: salvar (PUT + IndexedDB), executar (POST + SSE) e limpar execução. */
export function useWorkflowActions() {
  const t = useT();
  const qc = useQueryClient();

  const save = useCallback(
    async (opts?: { silent?: boolean }): Promise<boolean> => {
      const s = useEditorStore.getState();
      if (!s.workflowId) return false;
      const catalog = qc.getQueryData<NodeDefinition[]>(queryKeys.nodes);
      const wf = graphToWorkflow({ workflowId: s.workflowId, name: s.name, nodes: s.nodes, edges: s.edges }, catalog);
      const signature = graphSignature(s);
      try {
        await api.updateWorkflow(s.workflowId, wf);
        await saveLayout({
          workflowId: s.workflowId,
          positions: Object.fromEntries(s.nodes.map((n) => [n.id, { x: n.position.x, y: n.position.y }])),
          topoHash: hashTopology(
            s.nodes.map((n) => n.id),
            s.edges.map((e) => ({
              source: e.source,
              sourceHandle: e.sourceHandle ?? MAIN,
              target: e.target,
              targetHandle: e.targetHandle ?? MAIN,
            })),
          ),
          updatedAt: Date.now(),
        });
        useEditorStore.getState().markSaved(signature);
        qc.setQueryData(queryKeys.workflow(s.workflowId), wf);
        void qc.invalidateQueries({ queryKey: queryKeys.workflows });
        if (!opts?.silent) toast.success(t("toast.saved"));
        return true;
      } catch (e) {
        toast.error(t("toast.saveFailed"), { description: errorMessage(e) });
        return false;
      }
    },
    [qc, t],
  );

  const execute = useCallback(async () => {
    const s = useEditorStore.getState();
    if (!s.workflowId) return;
    // A Engine exige um ManualTriggerNode como ponto de entrada.
    if (!s.nodes.some((n) => n.data.nodeType === "ManualTriggerNode")) {
      useUiStore.getState().setNoTriggerOpen(true);
      return;
    }
    if (selectIsRunning(useExecutionStore.getState())) return;
    if (s.dirty) {
      const ok = await save({ silent: true });
      if (!ok) return;
      toast.info(t("toast.savedBeforeRun"));
    }
    try {
      await startExecution(s.workflowId, {
        onFinish: (status, error) => {
          if (status === "Completed") toast.success(t("toast.runCompleted"));
          else if (status === "Cancelled") toast.info(t("toast.runCancelled"));
          else toast.error(t("toast.runFailed"), { description: error ?? undefined });
        },
      });
    } catch (e) {
      toast.error(t("toast.runStartFailed"), { description: errorMessage(e) });
    }
  }, [save, t]);

  const cancel = useCallback(async () => {
    try {
      await cancelExecution();
    } catch (e) {
      toast.error(t("toast.runCancelFailed"), { description: errorMessage(e) });
    }
  }, [t]);

  const clear = useCallback(() => clearExecution(), []);

  return { save, execute, cancel, clear };
}
