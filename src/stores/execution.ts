import { create } from "zustand";
import type { RunRecord } from "@/lib/layout-db";
import type { NodeExecutionSnapshot, WorkflowExecutionSnapshot, WorkflowExecutionStatus } from "@/lib/api/types";

const isTerminal = (s: WorkflowExecutionStatus | null) =>
  s === "Completed" || s === "Failed" || s === "Cancelled";

interface ExecutionState {
  workflowId: string | null;
  executionId: string | null;
  /** status do workflow inteiro */
  status: WorkflowExecutionStatus | null;
  nodes: Record<string, NodeExecutionSnapshot>;
  error: string | null;
  starting: boolean;
  /** true enquanto o cancelamento foi solicitado e ainda aguardamos WorkflowCancelled / snapshot terminal */
  cancelling: boolean;
  /** execução antiga do histórico exibida no canvas (somente leitura) */
  viewingRunId: string | null;

  begin: (workflowId: string) => void;
  setExecutionId: (id: string) => void;
  setCancelling: (cancelling: boolean) => void;
  /** Evento SSE de nó. Um nó EveryToken pode transitar Running → Completed várias vezes. */
  setNode: (nodeId: string, snap: NodeExecutionSnapshot) => void;
  setStatus: (status: WorkflowExecutionStatus, error?: string | null) => void;
  /** `skip`: nós já atualizados por SSE (o snapshot pode estar mais velho). `force`: sobrescreve tudo. */
  applySnapshot: (snap: WorkflowExecutionSnapshot, opts?: { skip?: Set<string>; force?: boolean }) => void;
  viewRun: (run: RunRecord) => void;
  fail: (message: string) => void;
  clear: () => void;
}

const empty = {
  workflowId: null,
  executionId: null,
  status: null,
  nodes: {},
  error: null,
  starting: false,
  cancelling: false,
  viewingRunId: null,
};

export const useExecutionStore = create<ExecutionState>()((set) => ({
  ...empty,
  begin: (workflowId) => set({ ...empty, workflowId, starting: true, status: "Pending" }),
  setExecutionId: (executionId) => set({ executionId, starting: false }),
  setCancelling: (cancelling) => set({ cancelling }),
  setNode: (nodeId, snap) => set((s) => ({ nodes: { ...s.nodes, [nodeId]: snap } })),
  setStatus: (status, error) =>
    set((s) => ({
      status,
      error: error ?? null,
      cancelling: isTerminal(status) ? false : s.cancelling,
    })),
  applySnapshot: (snap, opts) =>
    set((s) => {
      const nodes = opts?.force ? { ...snap.nodes } : { ...s.nodes };
      if (!opts?.force) {
        for (const [id, n] of Object.entries(snap.nodes)) if (!opts?.skip?.has(id)) nodes[id] = n;
      }
      const status =
        opts?.force || s.status === null || s.status === "Pending" ? snap.status : s.status;
      return {
        nodes,
        status,
        error: opts?.force ? (snap.error ?? s.error) : s.error,
        cancelling: isTerminal(status) ? false : s.cancelling,
      };
    }),
  viewRun: (run) =>
    set({
      ...empty,
      workflowId: run.workflowId,
      executionId: run.id,
      status: run.status,
      nodes: run.nodes,
      error: run.error ?? null,
      viewingRunId: run.id,
    }),
  fail: (message) => set({ status: "Failed", error: message, starting: false, cancelling: false }),
  clear: () => set({ ...empty }),
}));

export const selectIsRunning = (s: ExecutionState) =>
  s.starting || s.status === "Pending" || s.status === "Running";
