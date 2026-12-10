"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useT } from "@/lib/i18n/provider";
import { FLOW, FLOW_ORDER, type FlowNodeId, type ParamRow } from "./flow-data";
import { EdgeLayer, Port, Slot, curve, inPort, outPort, routeBack, type Box, type EdgeSpec, type Orientation, type Pt } from "./graph";
import { JsonView, typeOf } from "./json-view";
import { KIND, NodeCard, StatusDot, type NodeStatus } from "./node-card";
import { CANCEL, useElementWidth, useOnceInView, useTokenSim } from "./sim";

interface FlowLayout {
  o: Orientation;
  height: number;
  boxes: Record<FlowNodeId, Box>;
  sink: Pt;
  compact: boolean;
  /** Y do meio do vão entre as duas linhas (só na grade 2x2): por ali passa a conexão que "volta". */
  wrapY?: number;
}

/**
 * Em telas largas os 4 nós ficam numa linha. Abaixo disso viram uma grade 2x2 (Trigger, HTTP / Set, If):
 * a conexão HTTP → Set "volta" para a linha de baixo com uma curva Bézier, como no editor.
 * Nunca há layout vertical empilhado, para a demo caber na tela do celular sem muito scroll.
 */
function computeLayout(cw: number): FlowLayout {
  if (cw >= 1030) {
    const widths = { trigger: 240, http: 184, set: 184, if: 224 };
    const ys = { trigger: 66, http: 14, set: 88, if: 34 };
    const hs = { trigger: 72, http: 72, set: 72, if: 100 };
    const sum = widths.trigger + widths.http + widths.set + widths.if;
    const gap = Math.min(96, (cw - sum - 76) / 3);
    const boxes = {} as Record<FlowNodeId, Box>;
    let x = 0;
    for (const id of FLOW_ORDER) {
      boxes[id] = { x, y: ys[id], w: widths[id], h: hs[id] };
      x += widths[id] + gap;
    }
    const t = outPort(boxes.if, "h", 0, 2);
    return { o: "h", height: 210, boxes, sink: { x: t.x + 52, y: t.y }, compact: false };
  }
  const roomy = cw >= 560;
  const padL = 18;
  const gap = roomy ? 48 : 30;
  const rowGap = roomy ? 56 : 48;
  const sinkRoom = roomy ? 76 : 32;
  const w = Math.max(108, Math.min(250, Math.floor((cw - padL - sinkRoom - gap) / 2)));
  const compact = w < 190;
  const h = compact ? 60 : 72;
  const ifH = compact ? 84 : 100;
  const x0 = padL + Math.max(0, Math.floor((cw - padL - sinkRoom - gap - 2 * w) / 2));
  const x1 = x0 + w + gap;
  const y1 = 6;
  const y2 = y1 + h + rowGap;
  const boxes: Record<FlowNodeId, Box> = {
    trigger: { x: x0, y: y1, w, h },
    http: { x: x1, y: y1, w, h },
    set: { x: x0, y: y2, w, h },
    if: { x: x1, y: y2, w, h: ifH },
  };
  const t = outPort(boxes.if, "h", 0, 2);
  return { o: "h", height: y2 + ifH + 8, boxes, sink: { x: t.x + (roomy ? 40 : 22), y: t.y }, compact, wrapY: y1 + h + rowGap / 2 };
}

interface EventRow {
  id: number;
  type: string;
  node?: string;
  ms: number;
}

type Tab = "input" | "params" | "output";
type View = Tab | "events";

const VIEWS: View[] = ["events", "input", "params", "output"];
const BOX =
  "mt-0 h-[232px] overflow-hidden rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_4%,transparent)] lg:h-[288px]";

const IDLE_STATUS: Record<FlowNodeId, NodeStatus> = { trigger: "idle", http: "idle", set: "idle", if: "idle" };

export function FlowStage() {
  const t = useT();
  const rootRef = useRef<HTMLElement>(null);
  const eventsRef = useRef<HTMLDivElement>(null);
  const [wrapRef, cw] = useElementWidth<HTMLDivElement>();
  const { reduced, tokens, begin, wait, fly, finishToken } = useTokenSim();

  const [status, setStatus] = useState(IDLE_STATUS);
  const [edgeState, setEdgeState] = useState<Record<string, EdgeSpec["state"]>>({});
  const [sinkOn, setSinkOn] = useState(false);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [selected, setSelected] = useState<FlowNodeId | null>(null);
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [view, setView] = useState<View>("events");
  const userPicked = useRef(false);

  const layout = useMemo(() => (cw > 0 ? computeLayout(cw) : null), [cw]);

  const run = useCallback(async () => {
    const g = begin();
    const t0 = performance.now();
    const emit = (type: string, node?: string) => {
      setEvents((prev) => [...prev, { id: prev.length, type, node, ms: Math.round(performance.now() - t0) }]);
      requestAnimationFrame(() => {
        const el = eventsRef.current;
        if (el) el.scrollTop = el.scrollHeight;
      });
    };
    setPhase("running");
    setEvents([]);
    setSinkOn(false);
    setEdgeState({});
    setStatus({ trigger: "pending", http: "pending", set: "pending", if: "pending" });
    const dwell: Record<FlowNodeId, number> = { trigger: 260, http: 950, set: 420, if: 380 };
    const after: Partial<Record<FlowNodeId, string>> = { trigger: "e1", http: "e2", set: "e3" };
    try {
      emit("WorkflowRunning");
      await wait(g, 320);
      for (const id of FLOW_ORDER) {
        const def = FLOW[id];
        setStatus((s) => ({ ...s, [id]: "running" }));
        emit("NodeRunning", def.title);
        await wait(g, dwell[id]);
        setStatus((s) => ({ ...s, [id]: "completed" }));
        emit("NodeCompleted", def.title);
        const edge = after[id];
        if (edge) {
          setEdgeState((s) => ({ ...s, [edge]: "flow" }));
          await fly(g, edge, 640, KIND[def.kind].color);
          setEdgeState((s) => ({ ...s, [edge]: "done" }));
        }
      }
      setEdgeState((s) => ({ ...s, e4: "flow" }));
      await fly(g, "e4", 520, "var(--success)");
      setEdgeState((s) => ({ ...s, e4: "done" }));
      setSinkOn(true);
      await wait(g, 200);
      emit("WorkflowCompleted");
      setPhase("done");
      if (!userPicked.current) setSelected("set");
    } catch (e) {
      if (e !== CANCEL) throw e;
    }
  }, [begin, wait, fly]);

  useOnceInView(rootRef, () => {
    if (!reduced) void run();
  });

  const pick = (id: FlowNodeId) => {
    userPicked.current = true;
    setSelected(id);
    // No celular só um painel aparece por vez: ao tocar num nó, mostra o inspetor.
    setView((v) => (v === "events" ? "params" : v));
  };

  const edges: EdgeSpec[] = useMemo(() => {
    if (!layout) return [];
    const { o, boxes, sink } = layout;
    const wrapY = layout.wrapY;
    const e2a = outPort(boxes.http, o);
    const e2b = inPort(boxes.set, o);
    const list: [string, Pt, Pt][] = [
      ["e1", outPort(boxes.trigger, o), inPort(boxes.http, o)],
      ["e2", e2a, e2b],
      ["e3", outPort(boxes.set, o), inPort(boxes.if, o)],
      ["e4", outPort(boxes.if, o, 0, 2), sink],
    ];
    return list.map(([id, a, b]) => ({
      id,
      d: id === "e2" && wrapY !== undefined ? routeBack(a, b, wrapY) : curve(a, b, o),
      state: edgeState[id] ?? "idle",
    }));
  }, [layout, edgeState]);

  const running = phase === "running";
  const wfStatus: "pending" | "running" | "completed" | null = phase === "idle" ? null : phase === "running" ? "running" : "completed";

  return (
    <section ref={rootRef} id="playground" aria-label={t("landing.stage.label")} className="scroll-mt-24">
      <div className="m-frame">
        <div className="flex items-center justify-between gap-3 px-3 pb-1 pt-3 sm:px-6 sm:pt-5">
          <div className="flex min-h-9 items-center gap-2 text-[13.5px] font-medium text-muted-foreground" aria-live="polite">
            {wfStatus ? (
              <>
                <StatusDot status={wfStatus} />
                <span className="text-foreground">{t(`landing.status.${wfStatus}`)}</span>
              </>
            ) : (
              <span className="hidden sm:inline">{t("landing.stage.inspectHint")}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void run()}
            disabled={running}
            className="m-btn m-btn-primary m-btn-sm"
          >
            {running ? (
              <>
                <span className="m-spin" />
                {t("landing.stage.running")}
              </>
            ) : phase === "done" ? (
              t("landing.stage.rerun")
            ) : (
              t("landing.stage.run")
            )}
          </button>
        </div>

        <div className="relative px-3 pb-4 pt-2 sm:px-6 sm:pb-5 sm:pt-3">
          <div aria-hidden className="m-dots pointer-events-none absolute inset-x-2 inset-y-0" />
          <div ref={wrapRef} className="relative" style={{ height: layout?.height ?? 260 }}>
            {layout && (
              <>
                <EdgeLayer width={cw} height={layout.height} edges={edges} tokens={tokens} reduced={reduced} onTokenDone={finishToken} />
                {FLOW_ORDER.map((id) => {
                  const b = layout.boxes[id];
                  const def = FLOW[id];
                  return (
                    <Slot key={id} box={b}>
                      <NodeCard
                        kind={def.kind}
                        title={def.title}
                        size={layout.compact ? "sm" : "md"}
                        compact={layout.compact}
                        wrap={layout.compact}
                        summary={layout.compact ? undefined : t(def.summary)}
                        status={status[id]}
                        selected={selected === id}
                        padRight={id === "if" && !layout.compact ? 40 : undefined}
                        onSelect={() => pick(id)}
                        play={
                          id === "trigger" && !layout.compact
                            ? { onPlay: () => void run(), label: t("landing.node.play"), disabled: running }
                            : undefined
                        }
                      />
                    </Slot>
                  );
                })}
                {FLOW_ORDER.filter((id) => id !== "trigger").map((id) => (
                  <Port key={`in-${id}`} p={inPort(layout.boxes[id], layout.o)} on={status[id] !== "idle"} />
                ))}
                {FLOW_ORDER.filter((id) => id !== "if").map((id) => (
                  <Port key={`out-${id}`} p={outPort(layout.boxes[id], layout.o)} on={status[id] === "completed"} />
                ))}
                <Port p={outPort(layout.boxes.if, layout.o, 0, 2)} on={sinkOn} />
                <Port p={outPort(layout.boxes.if, layout.o, 1, 2)} />
                <PortLabel p={outPort(layout.boxes.if, layout.o, 0, 2)} o={layout.o} text={t("landing.stage.outTrue")} />
                <PortLabel p={outPort(layout.boxes.if, layout.o, 1, 2)} o={layout.o} text={t("landing.stage.outFalse")} />
                <span
                  aria-hidden
                  className="absolute size-3 rounded-full transition-all duration-300"
                  style={{
                    left: layout.sink.x - 6,
                    top: layout.sink.y - 6,
                    background: sinkOn ? "var(--success)" : "var(--card)",
                    boxShadow: sinkOn
                      ? "0 0 0 4px color-mix(in oklab, var(--success) 25%, transparent)"
                      : "0 0 0 2px var(--edge)",
                  }}
                />
              </>
            )}
          </div>
        </div>

        <div className="border-t border-border/80 px-3 pt-3 lg:hidden">
          <div role="radiogroup" aria-label={t("landing.stage.events")} className="m-seg flex w-full">
            {VIEWS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={view === id}
                className="flex-1"
                style={{ minHeight: 34, padding: "0 4px", fontSize: 12.5 }}
                onClick={() => setView(id)}
              >
                {t(id === "events" ? "landing.stage.eventsShort" : `landing.insp.${id}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="grid p-3 sm:p-6 lg:grid-cols-[0.92fr_1.08fr] lg:gap-x-6 lg:border-t lg:border-border/80">
          <div className={view === "events" ? "hidden lg:block" : "block"}>
            <Inspector
              node={selected}
              status={selected ? status[selected] : "idle"}
              tab={view === "events" ? "params" : view}
              onTab={setView}
            />
          </div>
          <div className={view === "events" ? "block" : "hidden lg:block"}>
            <div className="hidden h-[38px] items-center lg:flex">
              <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-foreground">{t("landing.stage.events")}</h3>
            </div>
            <div className={`${BOX} lg:mt-3`} role="log" aria-live="off">
              <div ref={eventsRef} className="m-code m-scroll m-fade h-full overflow-y-auto p-3.5">
                {events.length === 0 ? (
                  <p className="font-sans text-[13px] leading-relaxed text-muted-foreground">{t("landing.stage.eventsEmpty")}</p>
                ) : (
                  events.map((ev) => (
                    <div key={ev.id} className="m-event flex items-baseline gap-2.5 py-[2px]">
                      <span
                        className="size-1.5 shrink-0 translate-y-[-1px] rounded-full"
                        style={{ background: ev.type.endsWith("Running") ? "var(--primary)" : "var(--success)" }}
                      />
                      <span className={`shrink-0 ${ev.type.endsWith("Running") ? "text-primary" : "text-[color:var(--json-string)]"}`}>{ev.type}</span>
                      {ev.node && <span className="truncate text-foreground">{ev.node}</span>}
                      <span className="ml-auto shrink-0 pl-1 text-[11px] text-muted-foreground tabular-nums">+{ev.ms}ms</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PortLabel({ p, o, text }: { p: Pt; o: Orientation; text: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute text-[10.5px] font-medium text-muted-foreground"
      style={
        o === "h"
          ? { left: p.x - 12, top: p.y, transform: "translate(-100%, -50%)" }
          : { left: p.x, top: p.y - 14, transform: "translate(-50%, -100%)" }
      }
    >
      {text}
    </span>
  );
}


function Inspector({ node, status, tab, onTab }: { node: FlowNodeId | null; status: NodeStatus; tab: Tab; onTab: (t: Tab) => void }) {
  const t = useT();
  const done = status === "completed";
  const def = node ? FLOW[node] : null;
  const tabs: Tab[] = ["input", "params", "output"];

  return (
    <div>
      <div className="hidden h-[38px] items-center justify-between gap-3 lg:flex">
        <h3 className="flex items-center gap-2.5 text-[13px] font-semibold tracking-[-0.01em] text-foreground">
          {def ? (
            <>
              <span className="size-2.5 rounded-[4px]" style={{ background: KIND[def.kind].color }} />
              {def.title}
            </>
          ) : (
            t("landing.insp.params")
          )}
        </h3>
        <div role="radiogroup" aria-label={def?.title} className="m-seg">
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={tab === id}
              style={{ minHeight: 32, padding: "0 12px", fontSize: 13 }}
              onClick={() => onTab(id)}
            >
              {t(`landing.insp.${id}`)}
            </button>
          ))}
        </div>
      </div>

      <div className={`${BOX} lg:mt-3`}>
        <div className="m-scroll m-fade h-full overflow-y-auto p-3.5">
          {def && (
            <p className="mb-2.5 flex items-center gap-2 text-[12.5px] font-semibold lg:hidden">
              <span className="size-2.5 rounded-[4px]" style={{ background: KIND[def.kind].color }} />
              {def.title}
            </p>
          )}
          {!def ? (
            <p className="text-[13px] leading-relaxed text-muted-foreground">{t("landing.stage.inspectHint")}</p>
          ) : tab === "params" ? (
            def.params.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">{t("landing.insp.noParams")}</p>
            ) : (
              <ul className="space-y-2.5">
                {def.params.map((p) => (
                  <ParamLine key={p.key} row={p} resolved={done} />
                ))}
              </ul>
            )
          ) : tab === "input" ? (
            def.input === null ? (
              <p className="text-[13px] text-muted-foreground">{t("landing.insp.noInput")}</p>
            ) : done ? (
              <JsonView value={def.input} />
            ) : (
              <p className="text-[13px] text-muted-foreground">{t("landing.insp.waiting")}</p>
            )
          ) : done ? (
            <div>
              {def.channel && (
                <p className="mb-2 text-[12.5px] text-muted-foreground">
                  {t("landing.insp.channel")}: <span className="m-code font-medium text-foreground">{def.channel}</span>
                </p>
              )}
              <JsonView value={def.output} />
            </div>
          ) : (
            <p className="text-[13px] text-muted-foreground">{t("landing.insp.waiting")}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ParamLine({ row, resolved }: { row: ParamRow; resolved: boolean }) {
  const t = useT();
  const isTemplate = row.resolved !== undefined;
  return (
    <li className="text-[13px]">
      <div className="text-muted-foreground">{row.key}</div>
      <div className="m-code mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className={isTemplate ? "text-primary" : "text-foreground"} title={isTemplate ? t("landing.insp.templateHint") : undefined}>
          {typeof row.raw === "string" ? row.raw : JSON.stringify(row.raw)}
        </span>
        {isTemplate && resolved && (
          <span className="m-event flex items-center gap-2">
            <span className="text-muted-foreground">=</span>
            <span className="font-medium text-foreground" title={t("landing.insp.resolvedHint")}>
              {JSON.stringify(row.resolved)}
            </span>
            <span className="rounded-md bg-secondary px-1.5 py-px font-sans text-[11px] text-muted-foreground">{typeOf(row.resolved)}</span>
          </span>
        )}
      </div>
    </li>
  );
}
