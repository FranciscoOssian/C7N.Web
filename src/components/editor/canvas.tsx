"use client";

import { useCallback } from "react";
import {
  Background,
  BackgroundVariant,
  Panel,
  ReactFlow,
  SelectionMode,
  useReactFlow,
  type Connection,
  type OnConnectEnd,
} from "@xyflow/react";
import { History, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";
import { useT } from "@/lib/i18n/provider";
import { NODE_H, NODE_W } from "@/lib/layout";
import { canConnect } from "@/lib/workflow-io";
import { clearExecution } from "@/lib/execution";
import { useEditorStore } from "@/stores/editor";
import { useExecutionStore } from "@/stores/execution";
import { selectAnyDialogOpen, useUiStore } from "@/stores/ui";
import { DRAG_MIME } from "./node-palette";
import { EdgeInspector } from "./edge-inspector";
import { CanvasDock } from "./canvas-dock";
import { C7NEdgeView } from "./edge-view";
import { C7NNodeView } from "./node-view";
import { useAddNode } from "./use-add-node";

const nodeTypes = { c7n: C7NNodeView };
const edgeTypes = { c7n: C7NEdgeView };
const SNAP_GRID: [number, number] = [16, 16];

export function Canvas() {
  const t = useT();
  const rf = useReactFlow();
  const addNode = useAddNode();

  const nodes = useEditorStore((s) => s.nodes);
  const edges = useEditorStore((s) => s.edges);
  const snapToGrid = useEditorStore((s) => s.snapToGrid);
  const onNodesChange = useEditorStore((s) => s.onNodesChange);
  const onEdgesChange = useEditorStore((s) => s.onEdgesChange);
  const dialogOpen = useUiStore(selectAnyDialogOpen);
  const viewingRun = useExecutionStore((s) => s.viewingRunId);

  const onConnect = useCallback(
    (c: Connection) => {
      const result = useEditorStore.getState().connect(c);
      if (result === "cycle") toast.info(t("toast.cycle"));
    },
    [t],
  );

  const isValidConnection = useCallback((c: { source: string; target: string; sourceHandle?: string | null; targetHandle?: string | null }) => {
    const s = useEditorStore.getState();
    return canConnect(s.nodes, s.edges, { ...c, sourceHandle: c.sourceHandle ?? null, targetHandle: c.targetHandle ?? null });
  }, []);

  // Soltar uma conexão no vazio abre o "+" rápido já ligado ao nó de origem (estilo n8n).
  const onConnectEnd = useCallback<OnConnectEnd>(
    (event, state) => {
      if (state.isValid || !state.fromNode || state.toNode || state.fromHandle?.type !== "source") return;
      const pt = "changedTouches" in event ? event.changedTouches[0] : event;
      const p = rf.screenToFlowPosition({ x: pt.clientX, y: pt.clientY });
      useUiStore.getState().openQuickAdd({
        sourceNodeId: state.fromNode.id,
        sourceHandle: state.fromHandle.id ?? "main",
        position: { x: p.x, y: p.y - NODE_H / 2 },
      });
    },
    [rf],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      const type = e.dataTransfer.getData(DRAG_MIME);
      if (!type) return;
      e.preventDefault();
      const p = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      addNode(type, { position: { x: p.x - NODE_W / 2, y: p.y - NODE_H / 2 } });
    },
    [rf, addNode],
  );

  return (
    <div
      className="relative size-full"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(DRAG_MIME)) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
        }
      }}
      onDrop={onDrop}
      onDoubleClick={(e) => {
        if (!(e.target as HTMLElement).classList.contains("react-flow__pane")) return;
        const p = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
        useUiStore.getState().openQuickAdd({ position: { x: p.x - NODE_W / 2, y: p.y - NODE_H / 2 } });
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={{ type: "c7n" }}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onConnectEnd={onConnectEnd}
        isValidConnection={isValidConnection}
        onNodeDragStart={() => useEditorStore.getState().commit()}
        onNodeDoubleClick={(_, node) => useUiStore.getState().openInspector(node.id)}
        onBeforeDelete={async () => {
          useEditorStore.getState().commit();
          return true;
        }}
        deleteKeyCode={dialogOpen ? null : ["Delete", "Backspace"]}
        selectionOnDrag
        panOnDrag={[1, 2]}
        panActivationKeyCode="Space"
        multiSelectionKeyCode={["Shift", "Meta", "Control"]}
        selectionMode={SelectionMode.Partial}
        snapToGrid={snapToGrid}
        snapGrid={SNAP_GRID}
        fitView
        fitViewOptions={{ padding: 0.25, maxZoom: 1 }}
        minZoom={0.1}
        maxZoom={2}
        zoomOnDoubleClick={false}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} />
        <CanvasDock />

        {viewingRun && (
          <Panel position="top-center">
            <div className="glass flex items-center gap-3 rounded-full px-4 py-2 text-[13px] shadow-[var(--shadow-float)]">
              <History className="size-3.5 text-muted-foreground" />
              <span>{t("history.viewing", { id: viewingRun.slice(0, 8) })}</span>
              <button type="button" onClick={clearExecution} className="font-semibold text-primary hover:opacity-70">
                {t("history.exit")}
              </button>
            </div>
          </Panel>
        )}

        <Panel position="top-right" className="!m-4 flex flex-col items-end gap-3">
          <Tip label={`${t("canvas.addNode")} (N)`}>
            <Button size="icon" className="glass size-10 rounded-full text-foreground shadow-[var(--shadow-float)] hover:bg-accent" variant="ghost" aria-label={t("canvas.addNode")} onClick={() => useUiStore.getState().openQuickAdd({})}>
              <Plus className="size-5" strokeWidth={2.25} />
            </Button>
          </Tip>
          <EdgeInspector />
        </Panel>
      </ReactFlow>

      {nodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="pointer-events-auto max-w-sm animate-[c7n-rise_320ms_var(--ease-spring)] text-center">
            <p className="text-[22px] font-semibold tracking-[-0.02em]">{t("canvas.emptyTitle")}</p>
            <p className="mx-auto mt-1.5 max-w-xs text-[14px] leading-snug text-muted-foreground">{t("canvas.emptyHint")}</p>
            <div className="mt-5 flex items-center justify-center gap-2">
              <Button onClick={() => addNode("ManualTriggerNode")}>
                <Play className="fill-current" /> {t("canvas.addTrigger")}
              </Button>
              <Button variant="secondary" onClick={() => useUiStore.getState().openQuickAdd({})}>
                {t("canvas.browseNodes")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
