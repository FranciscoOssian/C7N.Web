/**
 * Tipos do contrato da C7N.Api (espelham components.schemas do OpenAPI 3.1).
 * Para comparar com o contrato real: `npm run gen:api` gera src/lib/api/schema.d.ts.
 */

export const EXECUTION_POLICIES = ["WaitAll", "EveryToken", "OnDemand"] as const;
export type NodeExecutionPolicy = (typeof EXECUTION_POLICIES)[number];

export type NodeExecutionStatus = "Pending" | "Ready" | "Running" | "Completed" | "Failed" | "Cancelled";
/** Status do workflow inteiro: não tem "Ready" (isso é só de nó). */
export type WorkflowExecutionStatus = "Pending" | "Running" | "Completed" | "Failed" | "Cancelled";

export const EXECUTION_EVENT_TYPES = [
  "WorkflowRunning",
  "NodeRunning",
  "NodeCompleted",
  "NodeFailed",
  "NodeCancelled",
  "WorkflowCompleted",
  "WorkflowFailed",
  "WorkflowCancelled",
] as const;
export type ExecutionEventType = (typeof EXECUTION_EVENT_TYPES)[number];

export type ParameterFieldType = "String" | "Number" | "Boolean" | "Options" | "Json";

/** Schema: HttpRequestMethods */
export const HTTP_REQUEST_METHODS = ["GET", "POST", "PUT", "DELETE"] as const;
export type HttpRequestMethods = (typeof HTTP_REQUEST_METHODS)[number];

/** Schema: HttpRequestNodeParams */
export interface HttpRequestNodeParams {
  url: string;
  method?: HttpRequestMethods;
  path?: string | null;
  headers?: Record<string, string> | null;
  queryParameters?: Record<string, string> | null;
  body?: string | null;
  timeout?: number | string | null;
}

/** Schema: IfComparisonOperator */
export const IF_COMPARISON_OPERATORS = ["Equals", "NotEquals", "GreaterThan", "LessThan", "Contains"] as const;
export type IfComparisonOperator = (typeof IF_COMPARISON_OPERATORS)[number];

/** Schema: IfNodeParams */
export interface IfNodeParams {
  leftValue?: unknown;
  operator?: IfComparisonOperator;
  rightValue?: unknown;
}

/** Schema: SetNodeParams */
export interface SetNodeParams {
  values: Record<string, unknown>;
}

/** Schema: ManualTriggerNodeParams */
export type ManualTriggerNodeParams = Record<string, never>;

export interface ParameterDefinition {
  name: string;
  type: ParameterFieldType;
  options?: string[] | null;
}

export interface NodeDefinition {
  type: string;
  parameters: ParameterDefinition[];
  outputs: string[];
}

/** Discriminador polimórfico: `type` (HttpRequestNode | IfNode | SetNode | ManualTriggerNode | ...). */
export interface WorkflowNode {
  type: string;
  id: string;
  name: string;
  parameters: Record<string, unknown> | null;
  executionPolicy?: NodeExecutionPolicy;
}

export interface Connection {
  sourceNodeId: string;
  sourceOutputId: string;
  targetNodeId: string;
  targetInputId: string;
}

export interface Workflow {
  id: string;
  name: string;
  nodes: WorkflowNode[];
  connections: Connection[];
}

export interface WorkflowSummary {
  id: string;
  name: string;
}

export interface NodeExecutionSnapshot {
  status: NodeExecutionStatus;
  data?: Record<string, unknown> | null;
  error?: string | null;
}

export interface WorkflowExecutionSnapshot {
  id: string;
  workflowId: string;
  status: WorkflowExecutionStatus;
  nodes: Record<string, NodeExecutionSnapshot>;
  /** ISO 8601; null enquanto a execução ainda não começou */
  startedAt: string | null;
  /** ISO 8601; null enquanto não terminou */
  completedAt: string | null;
  error: string | null;
}

export interface ExecuteWorkflowResponse {
  executionId: string;
}

/** SSE: `event: NodeRunning|NodeCompleted|NodeFailed|NodeCancelled` */
export interface NodeEventPayload {
  kind?: "NodeEventPayload";
  nodeId: string;
  node: NodeExecutionSnapshot;
}

/** SSE: `event: WorkflowRunning|WorkflowCompleted|WorkflowFailed|WorkflowCancelled` */
export interface WorkflowEventPayload {
  kind?: "WorkflowEventPayload";
  status: WorkflowExecutionStatus;
  error?: string | null;
}
