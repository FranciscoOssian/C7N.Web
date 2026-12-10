import { Box, GitBranch, Globe, Braces, Play, type LucideIcon } from "lucide-react";
import type { NodeDefinition, ParameterDefinition } from "@/lib/api/types";
import { isPlainObject } from "@/lib/utils";

/**
 * Metadados SÓ visuais. O catálogo real (tipos, parâmetros, saídas) vem de GET /nodes;
 * tipos desconhecidos caem no fallback genérico (ícone "Box"), então novos nós em C# aparecem sozinhos.
 */
export type NodeCategory = "trigger" | "action" | "data" | "flow" | "other";
export const CATEGORY_ORDER: NodeCategory[] = ["trigger", "action", "data", "flow", "other"];

export interface NodeUi {
  icon: LucideIcon;
  colorVar: string;
  category: NodeCategory;
  label: string;
  hasInput: boolean;
  /** Defaults amigáveis ao instanciar o nó. */
  defaults?: Record<string, unknown>;
}

const KNOWN: Record<string, NodeUi> = {
  ManualTriggerNode: {
    icon: Play,
    colorVar: "--node-trigger",
    category: "trigger",
    label: "Manual Trigger",
    hasInput: false,
    defaults: {},
  },
  HttpRequestNode: {
    icon: Globe,
    colorVar: "--node-http",
    category: "action",
    label: "HTTP Request",
    hasInput: true,
    defaults: { url: "", method: "GET", timeout: 30 },
  },
  SetNode: {
    icon: Braces,
    colorVar: "--node-set",
    category: "data",
    label: "Set",
    hasInput: true,
    defaults: { values: {} },
  },
  IfNode: {
    icon: GitBranch,
    colorVar: "--node-if",
    category: "flow",
    label: "If",
    hasInput: true,
    defaults: { leftValue: "", operator: "Equals", rightValue: "" },
  },
};

export interface NumberFieldConfig {
  /** Valor sugerido exibido como placeholder quando o campo está vazio (nulo/omitido). */
  placeholder?: number;
  /** Mínimo aceito pelo backend (ex.: timeout <= 0 falha a execução). */
  min?: number;
  /** Campo int32 na API. */
  integer?: boolean;
}

const NUMBER_CONFIG: Record<string, NumberFieldConfig> = {
  timeout: { placeholder: 30, min: 1, integer: true },
};

export function humanizeType(type: string): string {
  return type
    .replace(/Node$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .trim();
}

export function humanizeParam(name: string): string {
  const spaced = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function getNodeUi(type: string): NodeUi {
  return (
    KNOWN[type] ?? {
      icon: Box,
      colorVar: "--node-other",
      category: "other",
      label: humanizeType(type) || type,
      hasInput: true,
    }
  );
}

export function numberConfig(paramName: string): NumberFieldConfig | undefined {
  return NUMBER_CONFIG[paramName];
}

function zeroValue(p: ParameterDefinition): unknown {
  switch (p.type) {
    case "String":
      return "";
    case "Boolean":
      return false;
    case "Options":
      return p.options?.[0] ?? "";
    case "Json":
      return {};
    default:
      return undefined; // Number: omitir (o backend usa o padrão dele)
  }
}

export function buildDefaultParameters(type: string, def?: NodeDefinition): Record<string, unknown> {
  const known = KNOWN[type];
  const out: Record<string, unknown> = {};
  if (known?.defaults) Object.assign(out, structuredClone(known.defaults));
  else if (def) {
    for (const p of def.parameters) {
      const v = zeroValue(p);
      if (v !== undefined) out[p.name] = v;
    }
  }
  return out;
}

const OP_SYMBOL: Record<string, string> = {
  Equals: "==",
  NotEquals: "!=",
  GreaterThan: ">",
  LessThan: "<",
  Contains: "contains",
};

const clip = (s: string, n = 34) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const show = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : JSON.stringify(v));

/** Resumo técnico compacto exibido no card do nó. */
export function summarizeNode(
  type: string,
  params: Record<string, unknown>,
  labels: { manual: string; keys: (n: number) => string },
): string {
  switch (type) {
    case "ManualTriggerNode":
      return labels.manual;
    case "HttpRequestNode": {
      const url = show(params.url) + show(params.path);
      return clip(`${show(params.method) || "GET"} ${url || "—"}`);
    }
    case "IfNode": {
      const op = OP_SYMBOL[show(params.operator)] ?? show(params.operator);
      return clip(`${show(params.leftValue) || "?"} ${op} ${show(params.rightValue) || "?"}`);
    }
    case "SetNode": {
      const n = isPlainObject(params.values) ? Object.keys(params.values).length : 0;
      return labels.keys(n);
    }
    default: {
      const first = Object.values(params).find((v) => typeof v === "string" && v);
      return first ? clip(String(first)) : "";
    }
  }
}
