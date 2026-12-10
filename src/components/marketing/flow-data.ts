import type { NodeKind } from "./node-card";
import type { DictKey } from "@/lib/i18n/dictionaries";

export type FlowNodeId = "trigger" | "http" | "set" | "if";

const ORDER = { id: 1042, userId: 7, paid: true, total: 129.9 };
const HTTP_OUT = { statusCode: 200, headers: { "content-type": ["application/json"] }, body: [ORDER] };
const SET_OUT = { ...HTTP_OUT, customer: 7, paid: true, total: 129.9 };

export interface ParamRow {
  key: string;
  raw: unknown;
  /** Presente quando `raw` é um template `<< ... >>`; vira o valor resolvido (com o tipo real). */
  resolved?: unknown;
}

export interface FlowNodeDef {
  kind: NodeKind;
  title: string;
  summary: DictKey;
  params: ParamRow[];
  input: unknown | null;
  output: unknown;
  channel?: string;
}

/** Dados simulados do playground: tudo local, nada vem da API. */
export const FLOW: Record<FlowNodeId, FlowNodeDef> = {
  trigger: {
    kind: "trigger",
    title: "Manual Trigger",
    summary: "landing.node.trigger.summary",
    params: [],
    input: null,
    output: {},
  },
  http: {
    kind: "http",
    title: "HTTP Request",
    summary: "landing.node.http.summary",
    params: [
      { key: "method", raw: "GET" },
      { key: "url", raw: "https://api.example.com/orders" },
      { key: "timeout", raw: 30 },
    ],
    input: {},
    output: HTTP_OUT,
  },
  set: {
    kind: "set",
    title: "Set",
    summary: "landing.node.set.summary",
    params: [
      { key: "customer", raw: "<< body[0].userId >>", resolved: 7 },
      { key: "paid", raw: "<< body[0].paid >>", resolved: true },
      { key: "total", raw: "<< body[0].total >>", resolved: 129.9 },
    ],
    input: HTTP_OUT,
    output: SET_OUT,
  },
  if: {
    kind: "if",
    title: "If",
    summary: "landing.node.if.summary",
    params: [
      { key: "leftValue", raw: "<< statusCode >>", resolved: 200 },
      { key: "operator", raw: "Equals" },
      { key: "rightValue", raw: 200 },
    ],
    input: SET_OUT,
    output: SET_OUT,
    channel: "true",
  },
};

export const FLOW_ORDER: FlowNodeId[] = ["trigger", "http", "set", "if"];
