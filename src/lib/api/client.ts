import type {
  ExecuteWorkflowResponse,
  NodeDefinition,
  Workflow,
  WorkflowExecutionSnapshot,
  WorkflowSummary,
} from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch {
    // status 0 = rede/CORS/servidor fora do ar
    throw new ApiError(0, `Cannot reach the API at ${API_URL}`);
  }

  if (!res.ok) {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      /* corpo vazio */
    }
    const detail =
      body && typeof body === "object"
        ? ((body as { detail?: string; title?: string }).detail ?? (body as { title?: string }).title)
        : undefined;
    throw new ApiError(res.status, detail ?? `${res.status} ${res.statusText}`, body);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const json = (body: unknown) => JSON.stringify(body);
const enc = encodeURIComponent;

export const api = {
  listWorkflows: () => request<WorkflowSummary[]>("/workflows"),
  getWorkflow: (id: string) => request<Workflow>(`/workflows/${enc(id)}`),
  createWorkflow: (wf: Workflow) => request<Workflow>("/workflows", { method: "POST", body: json(wf) }),
  updateWorkflow: (id: string, wf: Workflow) =>
    request<Workflow>(`/workflows/${enc(id)}`, { method: "PUT", body: json(wf) }),
  deleteWorkflow: (id: string) => request<void>(`/workflows/${enc(id)}`, { method: "DELETE" }),
  executeWorkflow: (id: string) =>
    request<ExecuteWorkflowResponse>(`/workflows/${enc(id)}/execute`, { method: "POST" }),
  getExecution: (id: string) => request<WorkflowExecutionSnapshot>(`/executions/${enc(id)}`),
  listExecutions: () => request<string[]>("/executions"),
  cancelExecution: (id: string) => request<void>(`/executions/${enc(id)}/cancel`, { method: "POST" }),
  deleteExecution: (id: string) => request<void>(`/executions/${enc(id)}`, { method: "DELETE" }),
  listNodes: () => request<NodeDefinition[]>("/nodes"),
  eventsUrl: (executionId: string) => `${API_URL}/executions/${enc(executionId)}/events`,
};
