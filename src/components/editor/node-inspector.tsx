"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { JsonTree } from "@/components/common/json-tree";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useNodeCatalog } from "@/lib/api/hooks";
import { EXECUTION_POLICIES } from "@/lib/api/types";
import { DEFAULT_EXECUTION_POLICY, type C7NNode } from "@/lib/graph-types";
import type { DictKey } from "@/lib/i18n/dictionaries";
import { useT } from "@/lib/i18n/provider";
import { getNodeUi } from "@/lib/node-meta";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";
import { useExecutionStore } from "@/stores/execution";
import { useUiStore } from "@/stores/ui";
import { NodeIconTile } from "./node-palette";
import { ParamField } from "./param-fields";
import { StatusBadge } from "./status-badge";

export function NodeInspector() {
  const nodeId = useUiStore((s) => s.inspectorNodeId);
  const close = useUiStore((s) => s.closeInspector);
  const node = useEditorStore((s) => s.nodes.find((n) => n.id === nodeId));

  return (
    <Dialog open={!!node} onOpenChange={(o) => !o && close()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="flex h-[88vh] w-[96vw] max-w-[1440px] flex-col gap-0 overflow-hidden rounded-[26px] p-0 sm:max-w-[1440px]">
        {node && <InspectorBody node={node} />}
      </DialogContent>
    </Dialog>
  );
}

function useCopyPath() {
  const t = useT();
  return (path: string) => {
    const text = `<< ${path} >>`;
    navigator.clipboard
      ?.writeText(text)
      .then(() => toast.success(t("toast.pathCopied", { path: text })))
      .catch(() => toast.error(t("toast.copyFailed")));
  };
}

function InspectorBody({ node }: { node: C7NNode }) {
  const t = useT();
  const ui = getNodeUi(node.data.nodeType);
  const status = useExecutionStore((s) => s.nodes[node.id]?.status);
  const updateNode = useEditorStore((s) => s.updateNode);

  return (
    <>
      <header className="flex items-center gap-4 px-6 pb-4 pt-5 pr-16">
        <NodeIconTile type={node.data.nodeType} className="size-12 rounded-[14px]" />
        <div className="min-w-0 flex-1">
          <DialogTitle className="sr-only">{node.data.name}</DialogTitle>
          <DialogDescription className="sr-only">{ui.label}</DialogDescription>
          <input
            value={node.data.name}
            onChange={(e) => updateNode(node.id, { name: e.target.value }, `name:${node.id}`)}
            aria-label={t("inspector.name")}
            className="w-full max-w-md rounded-lg bg-transparent px-1.5 py-0.5 text-[22px] font-semibold tracking-[-0.02em] outline-none transition-colors hover:bg-accent focus:bg-input"
          />
          <p className="px-1.5 text-[13px] text-muted-foreground">{ui.label}</p>
        </div>
        {status && <StatusBadge status={status} />}
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto bg-muted/60 p-3 pt-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] lg:overflow-hidden">
        <Column title={t("inspector.input")}>
          <InputColumn nodeId={node.id} />
        </Column>
        <Column title={t("inspector.parameters")}>
          <ParamsColumn node={node} />
        </Column>
        <Column title={t("inspector.output")}>
          <OutputColumn nodeId={node.id} />
        </Column>
      </div>
    </>
  );
}

function Column({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("flex min-h-64 min-w-0 flex-col overflow-hidden rounded-[18px] bg-card shadow-[var(--shadow-card)] lg:min-h-0", className)}>
      <h2 className="px-5 pb-1 pt-4 text-[13px] font-semibold text-muted-foreground">{title}</h2>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-2">{children}</div>
    </section>
  );
}

/* ------------------------------ Input (esquerda) ----------------------------- */

function InputColumn({ nodeId }: { nodeId: string }) {
  const t = useT();
  const copy = useCopyPath();
  const nodes = useEditorStore((s) => s.nodes);
  const edges = useEditorStore((s) => s.edges);
  const exec = useExecutionStore((s) => s.nodes);

  const sources = useMemo(() => {
    const ids = [...new Set(edges.filter((e) => e.target === nodeId).map((e) => e.source))];
    return ids.map((id) => ({ id, name: nodes.find((n) => n.id === id)?.data.name ?? id }));
  }, [edges, nodes, nodeId]);

  // O template `<< path >>` resolve contra as saídas dos nós anteriores MESCLADAS; mostramos exatamente isso.
  const merged = useMemo(() => {
    const out: Record<string, unknown> = {};
    for (const s of sources) Object.assign(out, exec[s.id]?.data ?? {});
    return out;
  }, [sources, exec]);

  if (sources.length === 0) return <p className="text-sm text-muted-foreground">{t("inspector.noInputs")}</p>;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">{t("inspector.inputHint")}</p>
      <p className="font-mono text-[11px] text-muted-foreground">
        {t("inspector.mergedFrom", { names: sources.map((s) => s.name).join(", ") })}
      </p>
      {Object.keys(merged).length > 0 ? (
        <JsonTree data={merged} onCopyPath={copy} />
      ) : (
        <p className="text-xs text-muted-foreground">{t("inspector.noData")}</p>
      )}
    </div>
  );
}

/* ---------------------------- Parâmetros (centro) ---------------------------- */

function ParamsColumn({ node }: { node: C7NNode }) {
  const t = useT();
  const { data: catalog, isLoading } = useNodeCatalog();
  const def = catalog?.find((d) => d.type === node.data.nodeType);
  const setParam = useEditorStore((s) => s.setParam);
  const setPolicy = useEditorStore((s) => s.setPolicy);
  const current = node.data.executionPolicy ?? DEFAULT_EXECUTION_POLICY;

  return (
    <div className="flex flex-col gap-5">
      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
      ) : !def ? (
        <p className="text-sm text-muted-foreground">{t("inspector.unknownType")}</p>
      ) : def.parameters.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("inspector.noParams")}</p>
      ) : (
        def.parameters.map((p) => (
          <ParamField
            key={p.name}
            def={p}
            value={node.data.parameters[p.name]}
            nodeType={node.data.nodeType}
            parameters={node.data.parameters}
            onChange={(v) => setParam(node.id, p.name, v)}
          />
        ))
      )}

      <div className="pt-2">
        <h3 className="mb-2 text-[13px] font-medium">{t("policy.title")}</h3>
        <div role="radiogroup" aria-label={t("policy.title")} className="grid grid-cols-3 gap-0.5 rounded-[11px] bg-secondary p-0.5">
          {EXECUTION_POLICIES.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={current === p}
              onClick={() => {
                if (p !== current) setPolicy(node.id, p);
              }}
              className={cn(
                "rounded-[9px] px-2 py-1.5 text-[12px] font-medium transition-all duration-200",
                current === p ? "bg-card shadow-[0_1px_3px_rgb(0_0_0/0.18)]" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {p}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] leading-snug text-muted-foreground">{t(`policy.${current}` as DictKey)}</p>
      </div>

      <p className="pt-2 text-[11px] text-muted-foreground/70">ID · <span className="font-mono">{node.id}</span></p>
    </div>
  );
}

/* ------------------------------ Output (direita) ----------------------------- */

function OutputColumn({ nodeId }: { nodeId: string }) {
  const t = useT();
  const copy = useCopyPath();
  const snap = useExecutionStore((s) => s.nodes[nodeId]);

  if (!snap) return <p className="text-sm text-muted-foreground">{t("inspector.noOutput")}</p>;

  return (
    <div className="flex flex-col gap-3">
      <StatusBadge status={snap.status} className="self-start" />
      {snap.status === "Failed" && (
        <pre className="whitespace-pre-wrap break-words rounded-md border border-destructive/40 bg-destructive/10 p-3 font-mono text-xs text-destructive">
          {snap.error ?? t("status.Failed")}
        </pre>
      )}
      {snap.status === "Cancelled" && (
        <p className="rounded-lg bg-muted px-3 py-2.5 text-[13px] text-muted-foreground">{t("inspector.cancelled")}</p>
      )}
      {snap.data ? (
        <JsonTree data={snap.data} onCopyPath={copy} />
      ) : (
        snap.status !== "Failed" &&
        snap.status !== "Cancelled" && <p className="text-sm text-muted-foreground">{t("inspector.noData")}</p>
      )}
    </div>
  );
}
