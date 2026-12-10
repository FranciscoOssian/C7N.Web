import { create } from "zustand";
import {
  type Connection as RFConnection,
  type EdgeChangeset,
  type NodeChangeset,
  type XYPosition,
} from "@xyflow/react";
import type { NodeDefinition, NodeExecutionPolicy, Workflow } from "@/lib/api/types";
import { MAIN, type C7NEdge, type C7NNode, type C7NNodeData } from "@/lib/graph-types";
import { GRID, autoLayout, findFreeSpot, positionAfter, type Positions } from "@/lib/layout";
import { buildDefaultParameters, getNodeUi } from "@/lib/node-meta";
import { newNodeId } from "@/lib/id";
import { canConnect, graphFromWorkflow, graphSignature, makeEdge, reaches } from "@/lib/workflow-io";

const MAX_HISTORY = 100;
const COALESCE_MS = 1000;

interface Snapshot {
  name: string;
  nodes: C7NNode[];
  edges: C7NEdge[];
}

export type ConnectResult = "ok" | "cycle" | "invalid";

export interface AddNodeArgs {
  type: string;
  def?: NodeDefinition;
  /** posição exata (drag & drop) */
  position?: XYPosition;
  /** posição desejada; desvia de nós existentes (clique na paleta) */
  near?: XYPosition;
  connectFrom?: { nodeId: string; handle: string };
}

interface EditorState {
  workflowId: string | null;
  name: string;
  nodes: C7NNode[];
  edges: C7NEdge[];
  savedSignature: string;
  dirty: boolean;
  past: Snapshot[];
  future: Snapshot[];
  snapToGrid: boolean;
  coalesceKey: string | null;
  coalesceAt: number;

  init: (wf: Workflow, positions: Positions) => void;
  reset: () => void;
  markSaved: (signature: string) => void;
  discardChanges: () => void;
  commit: (key?: string) => void;
  undo: () => void;
  redo: () => void;

  setName: (name: string) => void;
  onNodesChange: (changes: NodeChangeset<C7NNode>) => void;
  onEdgesChange: (changes: EdgeChangeset<C7NEdge>) => void;
  connect: (c: RFConnection) => ConnectResult;
  addNode: (args: AddNodeArgs) => string;
  updateNode: (id: string, patch: Partial<C7NNodeData>, key?: string) => void;
  setParam: (id: string, name: string, value: unknown) => void;
  setPolicy: (id: string, policy: NodeExecutionPolicy) => void;
  deleteNodes: (ids: string[]) => void;
  deleteEdge: (id: string) => void;
  duplicateNodes: (ids: string[]) => void;
  copySelection: () => number;
  paste: () => void;
  selectAll: () => void;
  autoLayoutAll: () => void;
  replaceGraph: (wf: Workflow) => void;
  toggleSnap: () => void;
}

let clipboard: { nodes: C7NNode[]; edges: C7NEdge[] } | null = null;
let pasteCount = 0;

function uniqueName(base: string, nodes: { data: { name: string } }[]): string {
  const stem = base.replace(/\s+\d+$/, "");
  const taken = new Set(nodes.map((n) => n.data.name));
  if (!taken.has(stem)) return stem;
  let i = 2;
  while (taken.has(`${stem} ${i}`)) i++;
  return `${stem} ${i}`;
}

const snap = (v: number) => Math.round(v / GRID) * GRID;
const positionsOf = (nodes: C7NNode[]): Positions => Object.fromEntries(nodes.map((n) => [n.id, n.position]));
const snapshotOf = (s: Pick<EditorState, "name" | "nodes" | "edges">): Snapshot => ({
  name: s.name,
  nodes: s.nodes,
  edges: s.edges,
});

/** Aplica um patch e recalcula o dirty state (workflow + posições vs. último salvo). */
function derive(s: EditorState, patch: Partial<EditorState>): Partial<EditorState> {
  const saved = patch.savedSignature ?? s.savedSignature;
  const sig = graphSignature({
    name: patch.name ?? s.name,
    nodes: patch.nodes ?? s.nodes,
    edges: patch.edges ?? s.edges,
  });
  return { ...patch, dirty: sig !== saved };
}

const initial = {
  workflowId: null,
  name: "",
  nodes: [] as C7NNode[],
  edges: [] as C7NEdge[],
  savedSignature: "",
  dirty: false,
  past: [] as Snapshot[],
  future: [] as Snapshot[],
  coalesceKey: null as string | null,
  coalesceAt: 0,
};

export const useEditorStore = create<EditorState>()((set, get) => {
  /** Clona nós (e as arestas entre eles) com novos IDs. */
  const cloneInto = (src: { nodes: C7NNode[]; edges: C7NEdge[] }, offset: XYPosition) => {
    get().commit();
    const s = get();
    const idMap = new Map<string, string>();
    const created: C7NNode[] = [];
    for (const n of src.nodes) {
      const id = newNodeId();
      idMap.set(n.id, id);
      created.push({
        ...n,
        id,
        selected: true,
        dragging: false,
        measured: undefined,
        position: { x: n.position.x + offset.x, y: n.position.y + offset.y },
        data: {
          ...structuredClone(n.data),
          name: uniqueName(n.data.name, [...s.nodes, ...created]),
        },
      });
    }
    const newEdges = src.edges
      .filter((e) => idMap.has(e.source) && idMap.has(e.target))
      .map((e) =>
        makeEdge(idMap.get(e.source)!, e.sourceHandle ?? MAIN, idMap.get(e.target)!, e.targetHandle ?? MAIN),
      );
    set((st) =>
      derive(st, {
        nodes: [...st.nodes.map((n) => (n.selected ? { ...n, selected: false } : n)), ...created],
        edges: [...st.edges.map((e) => (e.selected ? { ...e, selected: false } : e)), ...newEdges],
      }),
    );
  };

  return {
    ...initial,
    snapToGrid: false,

    init: (wf, positions) => {
      const { nodes, edges } = graphFromWorkflow(wf, positions);
      set({
        ...initial,
        workflowId: wf.id,
        name: wf.name,
        nodes,
        edges,
        savedSignature: graphSignature({ name: wf.name, nodes, edges }),
      });
    },
    reset: () => set({ ...initial }),
    markSaved: (signature) => set((s) => derive(s, { savedSignature: signature })),
    discardChanges: () => set((s) => ({ dirty: false, savedSignature: graphSignature(s) })),

    commit: (key) => {
      const s = get();
      const now = Date.now();
      if (key && key === s.coalesceKey && now - s.coalesceAt < COALESCE_MS) {
        set({ coalesceAt: now }); // edição contínua do mesmo campo = 1 passo de undo
        return;
      }
      set({
        past: [...s.past, snapshotOf(s)].slice(-MAX_HISTORY),
        future: [],
        coalesceKey: key ?? null,
        coalesceAt: now,
      });
    },
    undo: () => {
      const s = get();
      const prev = s.past[s.past.length - 1];
      if (!prev) return;
      set((st) =>
        derive(st, {
          ...prev,
          past: st.past.slice(0, -1),
          future: [snapshotOf(st), ...st.future],
          coalesceKey: null,
        }),
      );
    },
    redo: () => {
      const s = get();
      const next = s.future[0];
      if (!next) return;
      set((st) =>
        derive(st, {
          ...next,
          past: [...st.past, snapshotOf(st)],
          future: st.future.slice(1),
          coalesceKey: null,
        }),
      );
    },

    setName: (name) => {
      get().commit("workflow-name");
      set((s) => derive(s, { name }));
    },

    onNodesChange: (changes) =>
      set((s) => {
        const nodes = changes.applyTo(s.nodes);
        const affectsDirty = changes.toArray().some((c) => c.type === "position" || c.type === "remove" || c.type === "add" || c.type === "replace");
        return affectsDirty ? derive(s, { nodes }) : { nodes };
      }),
    onEdgesChange: (changes) =>
      set((s) => {
        const edges = changes.applyTo(s.edges);
        const affectsDirty = changes.toArray().some((c) => c.type === "remove" || c.type === "add" || c.type === "replace");
        return affectsDirty ? derive(s, { edges }) : { edges };
      }),

    connect: (c) => {
      const s = get();
      if (!canConnect(s.nodes, s.edges, c)) return "invalid";
      const cycle = reaches(
        s.edges.map((e) => ({ source: e.source, target: e.target })),
        c.target!,
        c.source!,
      );
      get().commit();
      set((st) =>
        derive(st, { edges: [...st.edges, makeEdge(c.source!, c.sourceHandle ?? MAIN, c.target!, c.targetHandle ?? MAIN)] }),
      );
      return cycle ? "cycle" : "ok";
    },

    addNode: ({ type, def, position, near, connectFrom }) => {
      get().commit();
      const s = get();
      const ui = getNodeUi(type);
      const id = newNodeId();
      const parent = connectFrom ? s.nodes.find((n) => n.id === connectFrom.nodeId) : undefined;

      let pos: XYPosition;
      if (position) pos = position;
      else if (near) pos = findFreeSpot(near, positionsOf(s.nodes));
      else if (parent) pos = positionAfter(parent.position, positionsOf(s.nodes));
      else pos = findFreeSpot({ x: 0, y: 0 }, positionsOf(s.nodes));
      if (s.snapToGrid) pos = { x: snap(pos.x), y: snap(pos.y) };

      const node: C7NNode = {
        id,
        type: "c7n",
        position: pos,
        selected: true,
        data: {
          nodeType: type,
          name: uniqueName(ui.label, s.nodes),
          parameters: buildDefaultParameters(type, def),
        },
      };
      set((st) =>
        derive(st, {
          nodes: [...st.nodes.map((n) => (n.selected ? { ...n, selected: false } : n)), node],
          edges: connectFrom && ui.hasInput ? [...st.edges, makeEdge(connectFrom.nodeId, connectFrom.handle, id)] : st.edges,
        }),
      );
      return id;
    },

    updateNode: (id, patch, key) => {
      get().commit(key);
      set((s) =>
        derive(s, { nodes: s.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)) }),
      );
    },
    setParam: (id, name, value) => {
      get().commit(`param:${id}:${name}`);
      set((s) =>
        derive(s, {
          nodes: s.nodes.map((n) => {
            if (n.id !== id) return n;
            const parameters = { ...n.data.parameters };
            if (value === undefined) delete parameters[name];
            else parameters[name] = value;
            return { ...n, data: { ...n.data, parameters } };
          }),
        }),
      );
    },
    setPolicy: (id, policy) => get().updateNode(id, { executionPolicy: policy }),

    deleteNodes: (ids) => {
      if (!ids.length) return;
      get().commit();
      const gone = new Set(ids);
      set((s) =>
        derive(s, {
          nodes: s.nodes.filter((n) => !gone.has(n.id)),
          edges: s.edges.filter((e) => !gone.has(e.source) && !gone.has(e.target)),
        }),
      );
    },

    deleteEdge: (id) => {
      get().commit();
      set((s) => derive(s, { edges: s.edges.filter((e) => e.id !== id) }));
    },

    duplicateNodes: (ids) => {
      const s = get();
      const picked = new Set(ids);
      cloneInto(
        { nodes: s.nodes.filter((n) => picked.has(n.id)), edges: s.edges },
        { x: 40, y: 40 },
      );
    },
    copySelection: () => {
      const s = get();
      const nodes = s.nodes.filter((n) => n.selected);
      if (!nodes.length) return 0;
      const ids = new Set(nodes.map((n) => n.id));
      clipboard = { nodes, edges: s.edges.filter((e) => ids.has(e.source) && ids.has(e.target)) };
      pasteCount = 0;
      return nodes.length;
    },
    paste: () => {
      if (!clipboard) return;
      pasteCount += 1;
      cloneInto(clipboard, { x: 40 * pasteCount, y: 40 * pasteCount });
    },

    selectAll: () => set((s) => ({ nodes: s.nodes.map((n) => (n.selected ? n : { ...n, selected: true })) })),

    autoLayoutAll: () => {
      get().commit();
      set((s) => {
        const pos = autoLayout(
          s.nodes.map((n) => n.id),
          s.edges.map((e) => ({ source: e.source, target: e.target })),
        );
        return derive(s, { nodes: s.nodes.map((n) => ({ ...n, position: pos[n.id] ?? n.position })) });
      });
    },

    replaceGraph: (wf) => {
      get().commit();
      const pos = autoLayout(
        wf.nodes.map((n) => n.id),
        wf.connections.map((c) => ({ source: c.sourceNodeId, target: c.targetNodeId })),
      );
      const { nodes, edges } = graphFromWorkflow(wf, pos);
      set((s) => derive(s, { name: wf.name, nodes, edges }));
    },

    toggleSnap: () => set((s) => ({ snapToGrid: !s.snapToGrid })),
  };
});
