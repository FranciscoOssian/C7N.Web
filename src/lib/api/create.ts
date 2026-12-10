import { api, ApiError } from "./client";
import type { Workflow } from "./types";
import { newWorkflowId } from "@/lib/id";

/** POST /workflows exige `id` no payload: geramos automaticamente (e tentamos de novo em 409). */
export async function createWorkflowWithFreshId(seed: Omit<Workflow, "id">): Promise<Workflow> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const wf: Workflow = { ...seed, id: newWorkflowId() };
    try {
      await api.createWorkflow(wf);
      return wf;
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) continue;
      throw e;
    }
  }
  throw new Error("Could not generate a unique workflow id");
}
