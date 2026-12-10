import dagre from "@dagrejs/dagre";

export const NODE_W = 252;
export const NODE_H = 80;
export const GRID = 16;
const H_GAP = 90;

export type Positions = Record<string, { x: number; y: number }>;
export interface LayoutEdge {
  source: string;
  target: string;
}

/** Hash não-criptográfico (cyrb53) — só detecta mudança de topologia. */
function cyrb53(str: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

/** Hash topológico: IDs dos nós + conexões (independe de posição/ordem). */
export function hashTopology(
  nodeIds: string[],
  connections: { source: string; sourceHandle: string; target: string; targetHandle: string }[],
): string {
  const nodes = [...nodeIds].sort().join("|");
  const edges = connections
    .map((c) => `${c.source}:${c.sourceHandle}>${c.target}:${c.targetHandle}`)
    .sort()
    .join("|");
  return cyrb53(`${nodes}#${edges}`);
}

/** Layout completo esquerda → direita com Dagre. */
export function autoLayout(nodeIds: string[], edges: LayoutEdge[]): Positions {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "LR", nodesep: 48, ranksep: H_GAP, marginx: 0, marginy: 0 });
  g.setDefaultEdgeLabel(() => ({}));
  nodeIds.forEach((id) => g.setNode(id, { width: NODE_W, height: NODE_H }));
  edges.forEach((e) => {
    if (e.source !== e.target) g.setEdge(e.source, e.target);
  });
  dagre.layout(g);

  const out: Positions = {};
  nodeIds.forEach((id) => {
    const n = g.node(id);
    out[id] = { x: Math.round(n.x - NODE_W / 2), y: Math.round(n.y - NODE_H / 2) };
  });
  return out;
}

const overlaps = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.abs(a.x - b.x) < NODE_W + 24 && Math.abs(a.y - b.y) < NODE_H + 24;

/** Procura uma posição livre descendo a partir da desejada. */
export function findFreeSpot(desired: { x: number; y: number }, occupied: Positions): { x: number; y: number } {
  const others = Object.values(occupied);
  const spot = { x: Math.round(desired.x), y: Math.round(desired.y) };
  for (let i = 0; i < 200 && others.some((o) => overlaps(spot, o)); i++) spot.y += NODE_H + 32;
  return spot;
}

/** Onde colocar um nó novo ligado a `parent`. */
export function positionAfter(parent: { x: number; y: number }, occupied: Positions) {
  return findFreeSpot({ x: parent.x + NODE_W + H_GAP, y: parent.y }, occupied);
}

/**
 * Preserva posições manuais já salvas e posiciona só quem está sem posição
 * (perto do nó pai, ou abaixo do conteúdo existente). Sem nenhuma posição salva → layout completo.
 */
export function reconcilePositions(nodeIds: string[], edges: LayoutEdge[], stored?: Positions): Positions {
  const result: Positions = {};
  if (stored) nodeIds.forEach((id) => stored[id] && (result[id] = stored[id]));
  if (Object.keys(result).length === 0) return autoLayout(nodeIds, edges);

  let missing = nodeIds.filter((id) => !result[id]);
  while (missing.length) {
    const placedNow: string[] = [];
    for (const id of missing) {
      const parentEdge = edges.find((e) => e.target === id && result[e.source]);
      if (parentEdge) {
        result[id] = positionAfter(result[parentEdge.source], result);
        placedNow.push(id);
      }
    }
    if (placedNow.length === 0) {
      // sem pai posicionado: coloca abaixo de tudo o que já existe
      const all = Object.values(result);
      const minX = Math.min(...all.map((p) => p.x));
      const maxY = Math.max(...all.map((p) => p.y));
      result[missing[0]] = findFreeSpot({ x: minX, y: maxY + NODE_H + 48 }, result);
      placedNow.push(missing[0]);
    }
    missing = missing.filter((id) => !placedNow.includes(id));
  }
  return result;
}
