import { api, ApiError } from "@/lib/api/client";
import { EXECUTION_EVENT_TYPES, type ExecutionEventType, type NodeEventPayload, type NodeExecutionStatus, type WorkflowEventPayload, type WorkflowExecutionStatus } from "@/lib/api/types";
import { useExecutionStore } from "@/stores/execution";
import { pruneRuns, saveRun } from "@/lib/layout-db";
import { errorMessage } from "@/lib/utils";

const toMs = (iso?: string | null) => {
  const n = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(n) ? n : undefined;
};
const isTerminal = (s: WorkflowExecutionStatus) => s === "Completed" || s === "Failed" || s === "Cancelled";
const NODE_STATUS: Partial<Record<ExecutionEventType, NodeExecutionStatus>> = {
  NodeRunning: "Running",
  NodeCompleted: "Completed",
  NodeFailed: "Failed",
  NodeCancelled: "Cancelled",
};

let source: EventSource | null = null;
let pollTimer: ReturnType<typeof setTimeout> | null = null;
let runToken = 0;
let cancellingExecutionId: string | null = null;
let activeSync: (() => Promise<void>) | null = null;

export function stopExecutionStream() {
  runToken++; // invalida callbacks pendentes da execução anterior
  activeSync = null;
  cancellingExecutionId = null;
  source?.close();
  source = null;
  if (pollTimer) clearTimeout(pollTimer);
  pollTimer = null;
}

export interface ExecutionCallbacks {
  onFinish?: (status: WorkflowExecutionStatus, error?: string | null) => void;
}

/**
 * POST /execute → abre o EventSource E busca o snapshot (nós rápidos podem terminar antes do SSE conectar).
 * Em WorkflowCompleted/WorkflowFailed/WorkflowCancelled: fecha o EventSource (evita reconexão automática) e faz um fetch final.
 */
export async function startExecution(workflowId: string, cb: ExecutionCallbacks = {}) {
  stopExecutionStream();
  const token = runToken;
  const store = () => useExecutionStore.getState();
  store().begin(workflowId);

  let executionId: string;
  try {
    ({ executionId } = await api.executeWorkflow(workflowId));
  } catch (e) {
    if (token === runToken) store().fail(errorMessage(e));
    throw e;
  }
  if (token !== runToken) return;
  store().setExecutionId(executionId);

  const startedAt = Date.now();
  void saveRun({ id: executionId, workflowId, status: "Running", startedAt, nodes: {} }).then(() => pruneRuns(workflowId));

  const touched = new Set<string>(); // nós já atualizados via SSE
  let finished = false;

  const finish = async (fallback: WorkflowExecutionStatus, error?: string | null) => {
    if (finished || token !== runToken) return;
    finished = true;
    activeSync = null;
    source?.close();
    source = null;
    if (pollTimer) clearTimeout(pollTimer);
    let status = fallback;
    let finalError = error;
    let official: { startedAt?: number; finishedAt?: number } = {};
    try {
      const snap = await api.getExecution(executionId);
      if (token !== runToken) return;
      store().applySnapshot(snap, { force: true }); // consistência total do snapshot
      if (isTerminal(snap.status)) status = snap.status;
      finalError = error ?? snap.error;
      official = { startedAt: toMs(snap.startedAt), finishedAt: toMs(snap.completedAt) };
    } catch {
      /* mantém o que veio por SSE */
    }
    if (token !== runToken) return;
    await saveRun({
      id: executionId,
      workflowId,
      status,
      startedAt: official.startedAt ?? startedAt,
      finishedAt: official.finishedAt ?? Date.now(),
      error: finalError,
      nodes: store().nodes,
    });
    if (token !== runToken) return;
    store().setStatus(status, finalError);
    cb.onFinish?.(status, finalError);
  };

  activeSync = async () => {
    if (finished || token !== runToken) return;
    try {
      const snap = await api.getExecution(executionId);
      if (finished || token !== runToken) return;
      if (isTerminal(snap.status)) {
        await finish(snap.status, snap.error);
      } else {
        store().applySnapshot(snap, { skip: touched });
      }
    } catch {
      /* SSE/polling continua cuidando */
    }
  };

  const poll = (startedAt = Date.now()) => {
    pollTimer = setTimeout(async () => {
      if (finished || token !== runToken) return;
      try {
        const snap = await api.getExecution(executionId);
        if (finished || token !== runToken) return;
        store().applySnapshot(snap, { force: true });
        if (isTerminal(snap.status)) return void finish(snap.status, snap.error);
      } catch {
        /* tenta de novo */
      }
      if (Date.now() - startedAt < 5 * 60_000) poll(startedAt);
      else void finish("Failed", "Lost connection to the execution stream");
    }, 1000);
  };

  const es = new EventSource(api.eventsUrl(executionId));
  source = es;

  for (const type of EXECUTION_EVENT_TYPES) {
    es.addEventListener(type, (ev) => {
      if (token !== runToken || finished) return;
      let payload: unknown;
      try {
        payload = JSON.parse((ev as MessageEvent).data);
      } catch {
        return;
      }
      if (type === "WorkflowRunning") {
        store().setStatus("Running");
      } else if (type === "WorkflowCompleted" || type === "WorkflowFailed" || type === "WorkflowCancelled") {
        const p = payload as WorkflowEventPayload;
        const fallback: WorkflowExecutionStatus =
          type === "WorkflowCompleted" ? "Completed" : type === "WorkflowCancelled" ? "Cancelled" : "Failed";
        void finish(p.status ?? fallback, p.error);
      } else {
        const p = payload as NodeEventPayload;
        touched.add(p.nodeId);
        store().setNode(p.nodeId, { ...p.node, status: p.node?.status ?? NODE_STATUS[type]! });
      }
    });
  }

  es.onerror = () => {
    if (token !== runToken || finished) return;
    // Em vez de deixar o browser reconectar em loop, caímos para polling do snapshot.
    es.close();
    if (source === es) source = null;
    poll();
  };

  api
    .getExecution(executionId)
    .then((snap) => {
      if (token !== runToken || finished) return;
      store().applySnapshot(snap, { skip: touched });
      if (isTerminal(snap.status)) void finish(snap.status, snap.error);
    })
    .catch(() => {});
}

/**
 * Solicita cancelamento cooperativo (202 Accepted).
 * Aguarda WorkflowCancelled no SSE (ou snapshot terminal via GET /executions/{id}) antes de liberar a UI.
 * Em 409 Conflict (terminou pouco antes), sincroniza com GET /executions/{id}.
 */
export async function cancelExecution(): Promise<void> {
  const st = useExecutionStore.getState();
  const executionId = st.executionId;
  if (!executionId || st.cancelling || cancellingExecutionId === executionId) return;
  if (st.status !== "Pending" && st.status !== "Running") return;

  const token = runToken;
  cancellingExecutionId = executionId;
  st.setCancelling(true);
  try {
    await api.cancelExecution(executionId);
  } catch (e) {
    if (token !== runToken) return;
    if (e instanceof ApiError && e.status === 409) {
      if (activeSync) {
        await activeSync();
      } else {
        try {
          const snap = await api.getExecution(executionId);
          if (token === runToken) useExecutionStore.getState().applySnapshot(snap, { force: true });
        } catch {
          /* ignore */
        }
      }
      if (token === runToken) {
        const current = useExecutionStore.getState().status;
        if (current && isTerminal(current)) useExecutionStore.getState().setCancelling(false);
      }
      return;
    }
    useExecutionStore.getState().setCancelling(false);
    throw e;
  } finally {
    if (cancellingExecutionId === executionId) cancellingExecutionId = null;
  }
}

export function clearExecution() {
  stopExecutionStream();
  useExecutionStore.getState().clear();
}
