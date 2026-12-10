import type { Connection as RFConnection } from "@xyflow/react";
import {
  EXECUTION_POLICIES,
  type NodeDefinition,
  type NodeExecutionPolicy,
  type Workflow,
} from "@/lib/api/types";
import { DEFAULT_EXECUTION_POLICY, MAIN, type C7NEdge, type C7NNode } from "@/lib/graph-types";
import { numberConfig } from "@/lib/node-meta";
import type { Positions } from "@/lib/layout";
import { isPlainObject } from "@/lib/utils";

export const edgeId = (s: string, sh: string, t: string, th: string) => `${s}:${sh}->${t}:${th}`;

export function makeEdge(
  source: string,
  sourceHandle: string,
  target: string,
  targetHandle: string = MAIN,
): C7NEdge {
  return {
    id: edgeId(source, sourceHandle, target, targetHandle),
    type: "c7n",
    source,
    sourceHandle,
    target,
    targetHandle,
  };
}

/** API → grafo do editor. */
export function graphFromWorkflow(wf: Workflow, positions: Positions) {
  const nodes: C7NNode[] = wf.nodes.map((n) => ({
    id: n.id,
    type: "c7n",
    position: positions[n.id] ?? { x: 0, y: 0 },
    data: {
      nodeType: n.type,
      name: n.name,
      parameters: n.parameters ?? {},
      executionPolicy: n.executionPolicy,
    },
  }));
  const edges: C7NEdge[] = wf.connections.map((c) =>
    makeEdge(c.sourceNodeId, c.sourceOutputId, c.targetNodeId, c.targetInputId || MAIN),
  );
  return { nodes, edges };
}

/**
 * Normaliza parâmetros antes de enviar à API:
 * - Remove `retries` legado de `HttpRequestNode` (removido do contrato).
 * - Para `Number`: converte strings numéricas, trunca inteiros, garante `min` (ex.: timeout >= 1) e omite campos vazios/nulos.
 */
export function sanitizeParameters(
  params: Record<string, unknown>,
  def?: NodeDefinition,
  nodeType?: string,
): Record<string, unknown> {
  const out = { ...params };
  const resolvedType = def?.type ?? nodeType;
  if (resolvedType === "HttpRequestNode" && (!def || !def.parameters.some((p) => p.name === "retries"))) {
    delete out.retries;
  }
  for (const p of def?.parameters ?? []) {
    if (p.type !== "Number") continue;
    const v = out[p.name];
    const empty = v === null || v === undefined || v === "" || (typeof v === "number" && !Number.isFinite(v));
    if (empty) {
      delete out[p.name];
      continue;
    }
    const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
    if (!Number.isFinite(n)) {
      delete out[p.name];
      continue;
    }
    const cfg = numberConfig(p.name);
    let clean = cfg?.integer ? Math.trunc(n) : n;
    if (cfg?.min !== undefined && clean < cfg.min) clean = cfg.min;
    out[p.name] = clean;
  }
  return out;
}

/** Grafo do editor → payload da API (sem posições: elas ficam só no IndexedDB). */
export function graphToWorkflow(
  s: { workflowId: string; name: string; nodes: C7NNode[]; edges: C7NEdge[] },
  catalog?: NodeDefinition[],
): Workflow {
  return {
    id: s.workflowId,
    name: s.name,
    nodes: s.nodes.map((n) => {
      const def = catalog?.find((d) => d.type === n.data.nodeType);
      return {
        type: n.data.nodeType,
        id: n.id,
        name: n.data.name,
        parameters: sanitizeParameters(n.data.parameters, def, n.data.nodeType),
        ...(n.data.executionPolicy ? { executionPolicy: n.data.executionPolicy } : {}),
      };
    }),
    connections: s.edges.map((e) => ({
      sourceNodeId: e.source,
      sourceOutputId: e.sourceHandle ?? MAIN,
      targetNodeId: e.target,
      targetInputId: e.targetHandle ?? MAIN,
    })),
  };
}

/** Assinatura estável do que é persistido (workflow + posições) → dirty state. */
export function graphSignature(s: { name: string; nodes: C7NNode[]; edges: C7NEdge[] }): string {
  return JSON.stringify([
    s.name,
    s.nodes.map((n) => [
      n.id,
      n.data.nodeType,
      n.data.name,
      n.data.parameters,
      n.data.executionPolicy ?? DEFAULT_EXECUTION_POLICY,
      Math.round(n.position.x),
      Math.round(n.position.y),
    ]),
    s.edges.map((e) => [e.source, e.sourceHandle, e.target, e.targetHandle]),
  ]);
}

/** `target` consegue chegar em `source`? (então source→target fecha um ciclo) */
export function reaches(edges: { source: string; target: string }[], from: string, to: string): boolean {
  const seen = new Set<string>();
  const stack = [from];
  while (stack.length) {
    const cur = stack.pop()!;
    if (cur === to) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    edges.forEach((e) => e.source === cur && stack.push(e.target));
  }
  return false;
}

/** Bloqueia só o óbvio (self-loop e aresta duplicada). Ciclos são PERMITIDOS (Redes de Petri). */
export function canConnect(
  nodes: C7NNode[],
  edges: C7NEdge[],
  c: Pick<RFConnection, "source" | "target" | "sourceHandle" | "targetHandle">,
): boolean {
  if (!c.source || !c.target || c.source === c.target) return false;
  if (!nodes.some((n) => n.id === c.source) || !nodes.some((n) => n.id === c.target)) return false;
  const id = edgeId(c.source, c.sourceHandle ?? MAIN, c.target, c.targetHandle ?? MAIN);
  return !edges.some((e) => e.id === id);
}

/** Valida o JSON colado/carregado antes de mandar para a API. Lança Error com a chave de i18n. */
export function parseWorkflowJson(text: string): Workflow {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("import.invalidJson");
  }
  if (!isPlainObject(raw) || typeof raw.name !== "string") throw new Error("import.invalidShape");
  const nodes = Array.isArray(raw.nodes) ? raw.nodes : [];
  const connections = Array.isArray(raw.connections) ? raw.connections : [];

  const ids = new Set<string>();
  for (const n of nodes) {
    if (!isPlainObject(n) || typeof n.id !== "string" || typeof n.type !== "string" || typeof n.name !== "string")
      throw new Error("import.invalidShape");
    ids.add(n.id);
  }
  for (const c of connections) {
    if (
      !isPlainObject(c) ||
      typeof c.sourceNodeId !== "string" ||
      typeof c.targetNodeId !== "string" ||
      typeof c.sourceOutputId !== "string" ||
      !ids.has(c.sourceNodeId) ||
      !ids.has(c.targetNodeId)
    )
      throw new Error("import.invalidShape");
  }

  return {
    id: typeof raw.id === "string" ? raw.id : "",
    name: raw.name,
    nodes: nodes.map((n) => {
      const node = n as Record<string, unknown>;
      const policy = EXECUTION_POLICIES.includes(node.executionPolicy as NodeExecutionPolicy)
        ? (node.executionPolicy as NodeExecutionPolicy)
        : undefined;
      return {
        type: node.type as string,
        id: node.id as string,
        name: node.name as string,
        parameters: isPlainObject(node.parameters) ? node.parameters : {},
        ...(policy ? { executionPolicy: policy } : {}),
      };
    }),
    connections: connections.map((c) => {
      const conn = c as Record<string, unknown>;
      return {
        sourceNodeId: conn.sourceNodeId as string,
        sourceOutputId: conn.sourceOutputId as string,
        targetNodeId: conn.targetNodeId as string,
        targetInputId: typeof conn.targetInputId === "string" ? conn.targetInputId : MAIN,
      };
    }),
  };
}

/** Placeholders `<< path.to.field >>` presentes em um texto. */
export function findPlaceholders(text: unknown): string[] {
  if (typeof text !== "string") return [];
  return [...text.matchAll(/<<\s*([^<>]+?)\s*>>/g)].map((m) => m[1]);
}
