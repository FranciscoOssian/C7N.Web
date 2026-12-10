import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { NodeExecutionSnapshot, WorkflowExecutionStatus } from "./api/types";
import type { Positions } from "./layout";

/** Metadados visuais (x, y) ficam SÓ no navegador, por workflowId. */
export interface LayoutRecord {
  workflowId: string;
  positions: Positions;
  topoHash: string;
  updatedAt: number;
}

/** Histórico LOCAL de execuções (só neste navegador; a API ainda não persiste execuções). */
export interface RunRecord {
  id: string;
  workflowId: string;
  status: WorkflowExecutionStatus;
  startedAt: number;
  finishedAt?: number;
  error?: string | null;
  nodes: Record<string, NodeExecutionSnapshot>;
}

export const MAX_RUNS_PER_WORKFLOW = 20;

interface C7NDB extends DBSchema {
  layouts: { key: string; value: LayoutRecord };
  runs: { key: string; value: RunRecord; indexes: { by_workflow: string } };
}

let dbPromise: Promise<IDBPDatabase<C7NDB>> | null = null;

function db() {
  if (!dbPromise) {
    dbPromise = openDB<C7NDB>("c7n-web", 2, {
      upgrade(d) {
        if (!d.objectStoreNames.contains("layouts")) d.createObjectStore("layouts", { keyPath: "workflowId" });
        if (!d.objectStoreNames.contains("runs")) {
          d.createObjectStore("runs", { keyPath: "id" }).createIndex("by_workflow", "workflowId");
        }
      },
    });
  }
  return dbPromise;
}

// IndexedDB pode estar indisponível (modo privado etc.): degradamos para "sem layout salvo".
export async function getLayout(workflowId: string): Promise<LayoutRecord | undefined> {
  try {
    return await (await db()).get("layouts", workflowId);
  } catch {
    return undefined;
  }
}

export async function saveLayout(record: LayoutRecord): Promise<void> {
  try {
    await (await db()).put("layouts", record);
  } catch {
    /* ignore */
  }
}

export async function deleteLayout(workflowId: string): Promise<void> {
  try {
    await (await db()).delete("layouts", workflowId);
  } catch {
    /* ignore */
  }
}

export async function saveRun(run: RunRecord): Promise<void> {
  try {
    await (await db()).put("runs", run);
  } catch {
    /* ignore */
  }
}

export async function getRuns(workflowId: string): Promise<RunRecord[]> {
  try {
    const runs = await (await db()).getAllFromIndex("runs", "by_workflow", workflowId);
    return runs.sort((a, b) => b.startedAt - a.startedAt);
  } catch {
    return [];
  }
}

export async function deleteRun(id: string): Promise<void> {
  try {
    await (await db()).delete("runs", id);
  } catch {
    /* ignore */
  }
}

export async function deleteRunsFor(workflowId: string): Promise<void> {
  const runs = await getRuns(workflowId);
  await Promise.all(runs.map((r) => deleteRun(r.id)));
}

/** Mantém só as últimas N execuções do workflow (os payloads podem ser grandes). */
export async function pruneRuns(workflowId: string, keep = MAX_RUNS_PER_WORKFLOW): Promise<void> {
  const runs = await getRuns(workflowId);
  await Promise.all(runs.slice(keep).map((r) => deleteRun(r.id)));
}
