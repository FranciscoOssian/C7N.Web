"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useT } from "@/lib/i18n/provider";
import {
  EdgeLayer,
  Port,
  Slot,
  curve,
  inPort,
  outPort,
  type Box,
  type EdgeSpec,
  type Orientation,
} from "./graph";
import { KIND, NodeCard, type NodeStatus } from "./node-card";
import { CANCEL, useElementWidth, useOnceInView, useTokenSim } from "./sim";

type Policy = "EveryToken" | "WaitAll" | "OnDemand";
const POLICIES: Policy[] = ["EveryToken", "WaitAll", "OnDemand"];
const DESC = {
  EveryToken: "landing.lab.every.desc",
  WaitAll: "landing.lab.waitAll.desc",
  OnDemand: "landing.lab.onDemand.desc",
} as const;

interface LabLayout {
  o: Orientation;
  height: number;
  a: Box;
  c: Box;
  b: Box;
}

const B_H = 164;

function computeLab(cw: number): LabLayout {
  if (cw >= 600) {
    const b: Box = { x: cw - 272, y: 28, w: 272, h: B_H };
    return {
      o: "h",
      height: 220,
      a: { x: 0, y: 0, w: 204, h: 72 },
      c: { x: 0, y: 114, w: 204, h: 72 },
      b,
    };
  }
  const half = Math.floor((cw - 12) / 2);
  const bw = Math.min(cw, 300);
  const bH = 154;
  return {
    o: "v",
    height: 60 + 58 + bH + 4,
    a: { x: 0, y: 0, w: half, h: 60 },
    c: { x: half + 12, y: 0, w: half, h: 60 },
    b: { x: (cw - bw) / 2, y: 60 + 58, w: bw, h: bH },
  };
}

type VerdictKey =
  | "idle"
  | "every1"
  | "every2"
  | "waitAll1"
  | "waitAll2"
  | "onDemand1"
  | "onDemand2";

export function PolicyLab() {
  const t = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  const [wrapRef, cw] = useElementWidth<HTMLDivElement>();
  const { reduced, tokens, begin, wait, fly, finishToken } = useTokenSim();

  const [policy, setPolicy] = useState<Policy>("EveryToken");
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [statuses, setStatuses] = useState<{
    a: NodeStatus;
    c: NodeStatus;
    b: NodeStatus;
  }>({ a: "idle", c: "idle", b: "idle" });
  const [arrived, setArrived] = useState({ a: false, c: false });
  const [runs, setRuns] = useState(0);
  const [edgeState, setEdgeState] = useState<Record<string, EdgeSpec["state"]>>(
    {},
  );

  const layout = useMemo(() => (cw > 0 ? computeLab(cw) : null), [cw]);

  const fire = useCallback(
    async (p: Policy) => {
      const g = begin();
      setPhase("running");
      setStatuses({ a: "pending", c: "pending", b: "pending" });
      setArrived({ a: false, c: false });
      setRuns(0);
      setEdgeState({});

      const got = { a: false, c: false };
      let count = 0;
      const runB = async () => {
        count += 1;
        setRuns(count);
        setStatuses((s) => ({ ...s, b: "running" }));
        await wait(g, 520);
        setStatuses((s) => ({ ...s, b: "completed" }));
      };
      const onArrive = async (who: "a" | "c") => {
        got[who] = true;
        setArrived({ ...got });
        if (p === "EveryToken") await runB();
        else if (got.a && got.c) await runB();
      };
      const branch = async (who: "a" | "c", dwell: number) => {
        setStatuses((s) => ({ ...s, [who]: "running" }));
        await wait(g, dwell);
        setStatuses((s) => ({ ...s, [who]: "completed" }));
        const edge = who === "a" ? "ea" : "ec";
        setEdgeState((s) => ({ ...s, [edge]: "flow" }));
        await fly(g, edge, 720, KIND.http.color);
        setEdgeState((s) => ({ ...s, [edge]: "done" }));
        await onArrive(who);
      };

      try {
        await Promise.all([branch("a", 600), branch("c", 1900)]);
        setPhase("done");
      } catch (e) {
        if (e !== CANCEL) throw e;
      }
    },
    [begin, wait, fly],
  );

  useOnceInView(
    rootRef,
    () => {
      if (!reduced) void fire("EveryToken");
    },
    0.4,
  );

  const choose = (p: Policy) => {
    setPolicy(p);
    void fire(p);
  };

  const edges: EdgeSpec[] = useMemo(() => {
    if (!layout) return [];
    const { o, a, b, c } = layout;
    return [
      {
        id: "ea",
        d: curve(outPort(a, o), inPort(b, o), o),
        state: edgeState.ea ?? "idle",
      },
      {
        id: "ec",
        d: curve(outPort(c, o), inPort(b, o), o),
        state: edgeState.ec ?? "idle",
      },
    ];
  }, [layout, edgeState]);

  const both = arrived.a && arrived.c;
  const anyArrived = arrived.a || arrived.c;
  let verdict: VerdictKey = "idle";
  if (phase !== "idle") {
    if (policy === "EveryToken")
      verdict = runs === 0 ? "idle" : both && runs >= 2 ? "every2" : "every1";
    else if (policy === "WaitAll")
      verdict =
        both && runs > 0 ? "waitAll2" : anyArrived ? "waitAll1" : "idle";
    else
      verdict =
        both && runs > 0 ? "onDemand2" : anyArrived ? "onDemand1" : "idle";
  }

  const partial = policy === "EveryToken" && runs === 1 && !arrived.c;
  const bStatus = statuses.b;
  const arrivedCount = Number(arrived.a) + Number(arrived.c);

  const pill = (text: string, ok: boolean, miss: boolean) => (
    <span className="m-pill" data-state={ok ? "ok" : miss ? "miss" : "idle"}>
      {ok && <Check className="size-2.5" strokeWidth={3.4} />}
      {text}
    </span>
  );

  const status =
    phase === "idle"
      ? null
      : policy === "WaitAll" && runs === 0
        ? t("landing.lab.arrived", { n: arrivedCount })
        : runs > 0
          ? t("landing.lab.ran", { n: runs })
          : t("landing.lab.waiting");

  return (
    <div
      ref={rootRef}
      className="m-frame"
      role="group"
      aria-label={t("landing.lab.label")}
    >
      <div className="grid lg:grid-cols-[minmax(0,360px)_1fr]">
        <div className="p-3 sm:p-6 lg:border-r lg:border-border/80">
          {/* Celular: segmentado + só a descrição da política escolhida (menos scroll) */}
          <div className="lg:hidden">
            <div role="radiogroup" aria-label={t("landing.lab.policy")} className="m-seg flex w-full">
              {POLICIES.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={p === policy}
                  onClick={() => choose(p)}
                  className="m-code flex-1"
                  style={{ fontSize: 12.5, padding: "0 4px" }}
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="m-lede mt-3 min-h-[63px] px-1 text-[14px] leading-snug text-muted-foreground">{t(DESC[policy])}</p>
          </div>
          <div
            role="radiogroup"
            aria-label={t("landing.lab.policy")}
            className="hidden space-y-2 lg:block"
          >
            {POLICIES.map((p) => {
              const on = p === policy;
              return (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => choose(p)}
                  className="block w-full rounded-2xl p-3.5 text-left transition-[background-color,box-shadow] duration-200"
                  style={{
                    background: on ? "var(--card)" : "transparent",
                    boxShadow: on
                      ? "var(--shadow-card), 0 0 0 1.5px var(--primary)"
                      : "none",
                  }}
                >
                  <span
                    className="m-code block text-[14px] font-medium"
                    style={{
                      color: on ? "var(--primary)" : "var(--foreground)",
                    }}
                  >
                    {p}
                  </span>
                  <span className="mt-1 block text-[13.5px] leading-snug text-muted-foreground">
                    {t(DESC[p])}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative flex flex-col p-3 pt-1 sm:p-6">
          <div
            aria-hidden
            className="m-dots pointer-events-none absolute inset-2"
          />
          <div className="relative flex justify-end">
            <button
              type="button"
              onClick={() => void fire(policy)}
              disabled={phase === "running"}
              className="m-btn m-btn-primary m-btn-sm disabled:opacity-60"
            >
              {phase === "running" ? (
                <>
                  <span className="m-spin" />
                  {t("landing.lab.firing")}
                </>
              ) : phase === "done" ? (
                t("landing.lab.refire")
              ) : (
                t("landing.lab.fire")
              )}
            </button>
          </div>
          <div className="relative flex flex-1 items-center py-3 sm:py-5">
            <div
              ref={wrapRef}
              className="relative w-full"
              style={{ height: layout?.height ?? 300 }}
            >
              {layout && (
                <>
                  <EdgeLayer
                    width={cw}
                    height={layout.height}
                    edges={edges}
                    tokens={tokens}
                    reduced={reduced}
                    onTokenDone={finishToken}
                  />
                  <Slot box={layout.a}>
                    <NodeCard
                      kind="http"
                      size={layout.o === "v" ? "sm" : "md"}
                      title={t("landing.lab.nodeA")}
                      summary={
                        layout.o === "v"
                          ? undefined
                          : t("landing.lab.nodeA.summary")
                      }
                      wrap={layout.o === "v"}
                      status={statuses.a}
                    />
                  </Slot>
                  <Slot box={layout.c}>
                    <NodeCard
                      kind="http"
                      size={layout.o === "v" ? "sm" : "md"}
                      title={t("landing.lab.nodeC")}
                      summary={
                        layout.o === "v"
                          ? undefined
                          : t("landing.lab.nodeC.summary")
                      }
                      wrap={layout.o === "v"}
                      status={statuses.c}
                    />
                  </Slot>
                  <Slot box={layout.b}>
                    <NodeCard
                      kind="http"
                      title={t("landing.lab.nodeB")}
                      summary={t("landing.lab.nodeB.summary")}
                      status={bStatus}
                      flash={
                        partial && bStatus === "completed" ? "warn" : undefined
                      }
                      footer={
                        <>
                          <span className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span
                              className="m-pill"
                              style={{ color: "var(--foreground)" }}
                            >
                              {policy}
                            </span>
                            {status && (
                              <span
                                className="m-pill"
                                data-state={
                                  partial
                                    ? "miss"
                                    : runs > 0 && both
                                      ? "ok"
                                      : "idle"
                                }
                              >
                                {status}
                              </span>
                            )}
                          </span>
                          <span className="mt-1.5 flex flex-wrap gap-1.5">
                            {pill(
                              "<< order.total >>",
                              arrived.a,
                              runs > 0 && !arrived.a,
                            )}
                            {pill(
                              "<< customer.id >>",
                              arrived.c,
                              runs > 0 && !arrived.c,
                            )}
                          </span>
                        </>
                      }
                    />
                  </Slot>
                  <Port
                    p={outPort(layout.a, layout.o)}
                    on={statuses.a === "completed"}
                  />
                  <Port
                    p={outPort(layout.c, layout.o)}
                    on={statuses.c === "completed"}
                  />
                  <Port p={inPort(layout.b, layout.o)} on={anyArrived} />
                </>
              )}
            </div>
          </div>
          <p aria-live="polite" className="sr-only">
            {t(`landing.lab.v.${verdict}`)}
          </p>
        </div>
      </div>
    </div>
  );
}
