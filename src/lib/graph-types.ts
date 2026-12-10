import type { Edge, Node } from "@xyflow/react";
import type { NodeExecutionPolicy } from "@/lib/api/types";

/** `data` de cada nó do React Flow = o nó do workflow sem id/posição. */
export type C7NNodeData = {
  nodeType: string;
  name: string;
  parameters: Record<string, unknown>;
  executionPolicy?: NodeExecutionPolicy;
};
export type C7NNode = Node<C7NNodeData, "c7n">;

export type C7NEdge = Edge<Record<string, never>, "c7n">;

/**
 * Padrão de ExecutionPolicy (`EveryToken`).
 * Usado pelo Inspector quando `executionPolicy` é omitido e pelo card do nó para exibir o badge apenas quando difere do padrão.
 */
export const DEFAULT_EXECUTION_POLICY = "EveryToken" as const;
export const MAIN = "main";
