"use client";

import { useEffect, useRef } from "react";
import type { TokenSpec } from "./sim";

export type Orientation = "h" | "v";
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Pt {
  x: number;
  y: number;
}

export const inPort = (b: Box, o: Orientation): Pt =>
  o === "h" ? { x: b.x, y: b.y + b.h / 2 } : { x: b.x + b.w / 2, y: b.y };

/** Porta de saída. Com 2 saídas (If), `i` escolhe true (0) ou false (1). */
export const outPort = (b: Box, o: Orientation, i = 0, n = 1): Pt => {
  const f = n === 1 ? 0.5 : 0.32 + 0.36 * i;
  return o === "h" ? { x: b.x + b.w, y: b.y + b.h * f } : { x: b.x + b.w * f, y: b.y + b.h };
};

/** Curva Bézier no mesmo estilo das conexões do editor. */
export function curve(a: Pt, b: Pt, o: Orientation, backDx = 30): string {
  if (o === "h") {
    // Conexão que "volta" para a linha de baixo (grade 2x2): laço curto, como o editor faz quando o destino fica atrás.
    const back = b.x < a.x + 8;
    const dx = back ? backDx : Math.max(36, Math.abs(b.x - a.x) * 0.5);
    return `M${a.x} ${a.y} C${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`;
  }
  const dy = Math.max(30, Math.abs(b.y - a.y) * 0.5);
  return `M${a.x} ${a.y} C${a.x} ${a.y + dy} ${b.x} ${b.y - dy} ${b.x} ${b.y}`;
}

/**
 * Conexão que quebra de linha (grade 2x2): sai pela direita, desce até o meio do vão entre as linhas,
 * volta por baixo dos cards e entra pela esquerda do destino. Cantos arredondados, no estilo das curvas do editor.
 */
export function routeBack(a: Pt, b: Pt, midY: number, margin = 12, r = 10): string {
  const x1 = a.x + margin;
  const x2 = b.x - margin;
  return [
    `M${a.x} ${a.y}`,
    `H${x1 - r}`,
    `Q${x1} ${a.y} ${x1} ${a.y + r}`,
    `V${midY - r}`,
    `Q${x1} ${midY} ${x1 - r} ${midY}`,
    `H${x2 + r}`,
    `Q${x2} ${midY} ${x2} ${midY + r}`,
    `V${b.y - r}`,
    `Q${x2} ${b.y} ${x2 + r} ${b.y}`,
    `H${b.x}`,
  ].join(" ");
}

export interface EdgeSpec {
  id: string;
  d: string;
  state: "idle" | "flow" | "done";
}

const STROKE: Record<EdgeSpec["state"], string> = {
  idle: "var(--edge)",
  flow: "var(--primary)",
  done: "color-mix(in oklab, var(--foreground) 38%, transparent)",
};

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

function TokenDot({ spec, d, reduced, onDone }: { spec: TokenSpec; d: string; reduced: boolean; onDone: (id: number) => void }) {
  const pathRef = useRef<SVGPathElement>(null);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    if (reduced) {
      onDoneRef.current(spec.id);
      return;
    }
    const len = path.getTotalLength();
    const place = (k: number) => {
      const lags = [0, 0.05, 0.1, 0];
      dots.current.forEach((c, i) => {
        if (!c) return;
        const pt = path.getPointAtLength(len * Math.max(0, ease(k) - lags[i === 3 ? 0 : i]));
        c.setAttribute("cx", String(pt.x));
        c.setAttribute("cy", String(pt.y));
      });
    };
    place(0);
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / spec.duration);
      place(k);
      if (k < 1) raf = requestAnimationFrame(tick);
      else onDoneRef.current(spec.id);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [spec.id, spec.duration, reduced]);

  return (
    <g>
      <path ref={pathRef} d={d} fill="none" stroke="none" />
      <circle ref={(el) => void (dots.current[3] = el)} r={11} style={{ fill: spec.color }} opacity={0.2} />
      <circle ref={(el) => void (dots.current[2] = el)} r={2.4} style={{ fill: spec.color }} opacity={0.35} />
      <circle ref={(el) => void (dots.current[1] = el)} r={3.3} style={{ fill: spec.color }} opacity={0.6} />
      <circle ref={(el) => void (dots.current[0] = el)} r={5} style={{ fill: spec.color }} />
    </g>
  );
}

export function EdgeLayer({
  width,
  height,
  edges,
  tokens,
  reduced,
  onTokenDone,
}: {
  width: number;
  height: number;
  edges: EdgeSpec[];
  tokens: TokenSpec[];
  reduced: boolean;
  onTokenDone: (id: number) => void;
}) {
  return (
    <svg className="pointer-events-none absolute inset-0 overflow-visible" width={width} height={height} aria-hidden>
      {edges.map((e) => (
        <path
          key={e.id}
          d={e.d}
          fill="none"
          strokeLinecap="round"
          strokeWidth={e.state === "flow" ? 2.25 : 1.75}
          className={e.state === "flow" ? "m-edge-dash" : undefined}
          style={{ stroke: STROKE[e.state], transition: "stroke 0.3s" }}
        />
      ))}
      {tokens.map((t) => {
        const edge = edges.find((e) => e.id === t.edgeId);
        return edge ? <TokenDot key={t.id} spec={t} d={edge.d} reduced={reduced} onDone={onTokenDone} /> : null;
      })}
    </svg>
  );
}

export function Port({ p, on }: { p: Pt; on?: boolean }) {
  return <span aria-hidden className="m-port" data-on={on ? "true" : "false"} style={{ left: p.x, top: p.y }} />;
}

export function Slot({ box, children }: { box: Box; children: React.ReactNode }) {
  return (
    <div className="absolute" style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
      {children}
    </div>
  );
}
