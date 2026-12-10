"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./client";

export const queryKeys = {
  workflows: ["workflows"] as const,
  workflow: (id: string) => ["workflow", id] as const,
  nodes: ["nodes"] as const,
};

export function useWorkflows() {
  return useQuery({ queryKey: queryKeys.workflows, queryFn: api.listWorkflows });
}

/** Catálogo dinâmico (GET /nodes): paleta, formulários e handles de saída. */
export function useNodeCatalog() {
  return useQuery({ queryKey: queryKeys.nodes, queryFn: api.listNodes, staleTime: 5 * 60_000 });
}
