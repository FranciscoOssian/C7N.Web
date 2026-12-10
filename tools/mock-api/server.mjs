#!/usr/bin/env node
/**
 * Fake C7N.Api for UI verification (zero dependencies).
 * Mirrors the CURRENT OpenAPI contract (docs/api-contract.md). If the real contract changes,
 * update this file in the same change. It is a test double, never a source of truth for the API.
 *
 *   node tools/mock-api/server.mjs            # listens on MOCK_PORT (default 5000)
 */
import http from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 5000);

const catalog = [
  { type: "ManualTriggerNode", parameters: [], outputs: ["main"] },
  {
    type: "HttpRequestNode",
    parameters: [
      { name: "url", type: "String" },
      { name: "method", type: "Options", options: ["GET", "POST", "PUT", "DELETE"] },
      { name: "path", type: "String" },
      { name: "headers", type: "Json" },
      { name: "queryParameters", type: "Json" },
      { name: "body", type: "String" },
      { name: "timeout", type: "Number" },
    ],
    outputs: ["main"],
  },
  { type: "SetNode", parameters: [{ name: "values", type: "Json" }], outputs: ["main"] },
  {
    type: "IfNode",
    parameters: [
      { name: "leftValue", type: "String" },
      { name: "operator", type: "Options", options: ["Equals", "NotEquals", "GreaterThan", "LessThan", "Contains"] },
      { name: "rightValue", type: "String" },
    ],
    outputs: ["true", "false"],
  },
];

const workflows = new Map();
workflows.set("wf1", {
  id: "wf1",
  name: "Demo flow",
  nodes: [
    { type: "ManualTriggerNode", id: "t1", name: "Manual Trigger", parameters: {} },
    { type: "HttpRequestNode", id: "h1", name: "HTTP Request", parameters: { url: "https://api.example.com/users", method: "GET", timeout: 30 } },
    { type: "IfNode", id: "i1", name: "If", parameters: { leftValue: "<< status >>", operator: "Equals", rightValue: "200" } },
    { type: "SetNode", id: "s1", name: "Set", parameters: { values: { ok: true } } },
  ],
  connections: [
    { sourceNodeId: "t1", sourceOutputId: "main", targetNodeId: "h1", targetInputId: "main" },
    { sourceNodeId: "h1", sourceOutputId: "main", targetNodeId: "i1", targetInputId: "main" },
  ],
});
workflows.set("wf2", { id: "wf2", name: "Empty", nodes: [], connections: [] });

/** id -> WorkflowExecutionSnapshot (+ private `wf`) */
const executions = new Map();

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" };
const send = (res, code, body) => {
  res.writeHead(code, { ...cors, "Content-Type": "application/json" });
  res.end(body === undefined ? "" : JSON.stringify(body));
};
const readBody = (req) =>
  new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => resolve(data ? JSON.parse(data) : null));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const snapshot = (e) => ({
  id: e.id, workflowId: e.workflowId, status: e.status, nodes: e.nodes,
  startedAt: e.startedAt, completedAt: e.completedAt, error: e.error,
});

http
  .createServer(async (req, res) => {
    const p = new URL(req.url, "http://x").pathname.split("/").filter(Boolean);
    if (req.method === "OPTIONS") return send(res, 204);

    if (p[0] === "nodes") return send(res, 200, catalog);

    if (p[0] === "workflows" && p.length === 1) {
      if (req.method === "GET") return send(res, 200, [...workflows.values()].map(({ id, name }) => ({ id, name })));
      const body = await readBody(req);
      if (workflows.has(body.id)) return send(res, 409);
      workflows.set(body.id, body);
      return send(res, 201, body);
    }
    if (p[0] === "workflows" && p.length === 2) {
      const wf = workflows.get(p[1]);
      if (!wf) return send(res, 404);
      if (req.method === "GET") return send(res, 200, wf);
      if (req.method === "PUT") {
        const body = await readBody(req);
        if (body.id !== p[1]) return send(res, 400);
        workflows.set(p[1], body);
        return send(res, 200, body);
      }
      if (req.method === "DELETE") return workflows.delete(p[1]), send(res, 204);
    }
    if (p[0] === "workflows" && p[2] === "execute") {
      const wf = workflows.get(p[1]);
      if (!wf) return send(res, 404);
      const id = `ex${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const nodes = Object.fromEntries(wf.nodes.map((n) => [n.id, { status: "Pending" }]));
      executions.set(id, { id, workflowId: wf.id, status: "Pending", nodes, startedAt: null, completedAt: null, error: null, wf, cancelRequested: false });
      return send(res, 202, { executionId: id });
    }

    if (p[0] === "executions" && p.length === 1) return send(res, 200, [...executions.keys()]);
    if (p[0] === "executions" && p.length === 2) {
      const e = executions.get(p[1]);
      if (!e) return send(res, 404);
      if (req.method === "DELETE") {
        if (e.status === "Pending" || e.status === "Running") {
          return send(res, 409, { title: "Conflict", detail: "Execution is still active; cancel it via POST /executions/{id}/cancel first." });
        }
        return executions.delete(p[1]), send(res, 204);
      }
      return send(res, 200, snapshot(e));
    }
    if (p[0] === "executions" && p[2] === "cancel" && req.method === "POST") {
      const e = executions.get(p[1]);
      if (!e) return send(res, 404);
      if (e.status === "Completed" || e.status === "Failed" || e.status === "Cancelled") {
        return send(res, 409, { title: "Conflict", detail: "Execution has already finished." });
      }
      e.cancelRequested = true;
      return send(res, 202);
    }
    if (p[0] === "executions" && p[2] === "events") {
      const e = executions.get(p[1]);
      if (!e) return send(res, 404);
      res.writeHead(200, { ...cors, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
      const emit = (name, data) => res.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
      const cancelExecution = () => {
        e.status = "Cancelled";
        e.completedAt = new Date().toISOString();
        e.error = "The operation was canceled.";
        emit("WorkflowCancelled", { kind: "WorkflowEventPayload", status: "Cancelled", error: e.error });
        return res.end();
      };
      e.status = "Running";
      e.startedAt = new Date().toISOString();
      emit("WorkflowRunning", { kind: "WorkflowEventPayload", status: "Running" });
      for (const n of e.wf.nodes) {
        if (e.cancelRequested) return cancelExecution();
        e.nodes[n.id] = { status: "Running" };
        emit("NodeRunning", { kind: "NodeEventPayload", nodeId: n.id, node: e.nodes[n.id] });
        for (let step = 0; step < 6; step++) {
          await sleep(50);
          if (e.cancelRequested) {
            e.nodes[n.id] = { status: "Cancelled", error: "A task was canceled." };
            emit("NodeCancelled", { kind: "NodeEventPayload", nodeId: n.id, node: e.nodes[n.id] });
            return cancelExecution();
          }
        }
        const data =
          n.type === "HttpRequestNode"
            ? { status: 200, headers: { "content-type": ["application/json"], etag: ['"demo"'] }, body: { userId: 7, items: [1, 2] } }
            : { status: 200, body: { userId: 7, items: [1, 2] } };
        e.nodes[n.id] = { status: "Completed", data };
        emit("NodeCompleted", { kind: "NodeEventPayload", nodeId: n.id, node: e.nodes[n.id] });
        await sleep(100);
      }
      e.status = "Completed";
      e.completedAt = new Date().toISOString();
      emit("WorkflowCompleted", { kind: "WorkflowEventPayload", status: "Completed" });
      return res.end();
    }
    send(res, 404);
  })
  .listen(PORT, () => console.log(`[mock-api] listening on :${PORT}`));
