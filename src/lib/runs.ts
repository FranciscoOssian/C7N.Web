import { api, ApiError } from "@/lib/api/client";
import type { WorkflowExecutionSnapshot } from "@/lib/api/types";
import { deleteRun, getRuns, type RunRecord } from "@/lib/layout-db";

/** Limite de consultas ao servidor ao abrir o histórico (GET /executions só devolve IDs). */
const MAX_SERVER_LOOKUPS = 200;

const toMs = (iso?: string | null) => {
  const n = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

export function runFromSnapshot(s: WorkflowExecutionSnapshot, fallbackStart?: number): RunRecord {
  return {
    id: s.id,
    workflowId: s.workflowId,
    status: s.status,
    startedAt: toMs(s.startedAt) ?? fallbackStart ?? 0,
    finishedAt: toMs(s.completedAt),
    error: s.error,
    nodes: s.nodes ?? {},
  };
}

/**
 * Histórico = cópia local (IndexedDB) + o que o servidor ainda guarda para este workflow.
 * O servidor vence em caso de conflito (horários e status oficiais). Se a API falhar, usa só o local.
 */
export async function loadRuns(workflowId: string): Promise<{ runs: RunRecord[]; activeServerIds: string[]; serverOk: boolean }> {
  const byId = new Map((await getRuns(workflowId)).map((r) => [r.id, r]));
  const activeServerIds: string[] = [];
  let serverOk = true;
  try {
    const ids = (await api.listExecutions()).slice(0, MAX_SERVER_LOOKUPS);
    const results = await Promise.allSettled(ids.map((id) => api.getExecution(id)));
    for (const r of results) {
      if (r.status === "fulfilled" && r.value.workflowId === workflowId) {
        if (r.value.status === "Pending" || r.value.status === "Running") activeServerIds.push(r.value.id);
        byId.set(r.value.id, runFromSnapshot(r.value, byId.get(r.value.id)?.startedAt));
      }
    }
  } catch {
    serverOk = false;
  }
  return { runs: [...byId.values()].sort((a, b) => b.startedAt - a.startedAt), activeServerIds, serverOk };
}

/** Apaga no servidor e depois remove a cópia local (404 / offline é tolerado; 409 Conflict aborta sem corromper o local). */
export async function removeRun(id: string): Promise<void> {
  try {
    await api.deleteExecution(id);
  } catch (e) {
    if (!(e instanceof ApiError) || (e.status !== 404 && e.status !== 0)) throw e;
  }
  await deleteRun(id);
}
