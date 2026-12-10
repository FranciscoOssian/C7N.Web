"use client";

import { Check } from "lucide-react";
import type { DictKey } from "@/lib/i18n/dictionaries";
import { Link } from "@/lib/i18n/link";
import { useT } from "@/lib/i18n/provider";
import { GITHUB_URL } from "./constants";
import { GithubIcon } from "./github-icon";
import { typeOf } from "./json-view";
import { IconTile, NodeCard, StatusDot, type NodeKind } from "./node-card";
import { PolicyLab } from "./policy-lab";

const WRAP = "mx-auto w-full max-w-[1180px] px-4 sm:px-8";
const H2 = "m-h2 text-[clamp(2rem,4.8vw,3.4rem)]";

/* ───────────────────────── Laboratório ───────────────────────── */

export function LabSection() {
  const t = useT();
  return (
    <section className={`${WRAP} pt-16 sm:pt-36`}>
      <div id="lab" className="scroll-mt-24">
        <h2 className={`${H2} max-w-[14ch]`}>{t("landing.lab.title")}</h2>
        <p className="m-lede mt-5 max-w-[640px] text-[17px] leading-relaxed text-muted-foreground">{t("landing.lab.intro")}</p>
        <div className="mt-10 sm:mt-12">
          <PolicyLab />
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Diferenciais ───────────────────────── */

const TEMPLATE_ROWS: { src: string; value: unknown; shown: string }[] = [
  { src: "<< body[0].userId >>", value: 7, shown: "7" },
  { src: "<< body[0].paid >>", value: true, shown: "true" },
  { src: "<< body[0] >>", value: { id: 1042 }, shown: '{ "id": 1042, … }' },
  { src: "/users/<< body[0].userId >>", value: "/users/7", shown: '"/users/7"' },
];

function TemplateVisual() {
  const t = useT();
  return (
    <div className="flex flex-col justify-center rounded-3xl bg-card p-5 sm:p-6 lg:min-h-[368px]" style={{ boxShadow: "var(--shadow-card)" }}>
      <ul className="divide-y divide-border">
        {TEMPLATE_ROWS.map((r) => (
          <li key={r.src} className="grid grid-cols-[1fr_auto] items-start gap-x-3 py-3.5 first:pt-0">
            <span className="min-w-0 leading-[1.7]">
              <span className="m-code whitespace-nowrap text-primary">{r.src}</span>{" "}
              <span className="text-muted-foreground">=</span>{" "}
              <span className="m-code whitespace-nowrap font-medium text-foreground">{r.shown}</span>
            </span>
            <span className="mt-0.5 rounded-md bg-secondary px-1.5 py-px text-[11px] text-muted-foreground">{typeOf(r.value)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] leading-snug text-muted-foreground">{t("landing.why.templates.note")}</p>
    </div>
  );
}

function LifecycleVisual() {
  const t = useT();
  const cards: { kind: NodeKind; title: string; status: "completed" | "running" | "pending" }[] = [
    { kind: "http", title: "HTTP Request", status: "completed" },
    { kind: "set", title: "Set", status: "running" },
    { kind: "if", title: "If", status: "pending" },
  ];
  const legend = ["pending", "running", "completed", "failed", "cancelled"] as const;
  return (
    <div className="flex flex-col justify-center rounded-3xl bg-[color-mix(in_oklab,var(--foreground)_4%,transparent)] p-5 sm:p-6 lg:min-h-[368px]">
      <div className="mx-auto w-full max-w-[300px]">
        {cards.map((c, i) => (
          <div key={c.title}>
            <div className="h-[64px]">
              <NodeCard kind={c.kind} size="sm" title={c.title} status={c.status} />
            </div>
            {i < cards.length - 1 && <div className="ml-[31px] h-5 w-px" style={{ background: "var(--edge)" }} aria-hidden />}
          </div>
        ))}
      </div>
      <ul className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2.5">
        {legend.map((s) => (
          <li key={s} className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <StatusDot status={s} />
            {t(`landing.status.${s}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CatalogVisual() {
  const t = useT();
  const items: { kind: NodeKind; title: string; desc: DictKey }[] = [
    { kind: "trigger", title: "Manual Trigger", desc: "landing.why.open.trigger" },
    { kind: "http", title: "HTTP Request", desc: "landing.why.open.http" },
    { kind: "set", title: "Set", desc: "landing.why.open.set" },
    { kind: "if", title: "If", desc: "landing.why.open.if" },
  ];
  return (
    <div className="flex flex-col justify-center rounded-3xl bg-card p-5 sm:p-6 lg:min-h-[368px]" style={{ boxShadow: "var(--shadow-card)" }}>
      <ul className="divide-y divide-border">
        {items.map((i) => (
          <li key={i.title} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
            <IconTile kind={i.kind} />
            <div className="min-w-0">
              <div className="text-[14.5px] font-semibold tracking-[-0.012em]">{i.title}</div>
              <div className="text-[13.5px] leading-snug text-muted-foreground">{t(i.desc)}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeatureRow({ title, body, visual, flip }: { title: DictKey; body: DictKey; visual: React.ReactNode; flip?: boolean }) {
  const t = useT();
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
      <div className={flip ? "lg:order-2" : undefined}>
        <h3 className="text-[24px] font-semibold leading-tight tracking-[-0.03em] sm:text-[28px]">{t(title)}</h3>
        <p className="m-lede mt-4 max-w-[520px] text-[16.5px] leading-relaxed text-muted-foreground">{t(body)}</p>
      </div>
      <div className={flip ? "lg:order-1" : undefined}>{visual}</div>
    </div>
  );
}

export function WhySection() {
  const t = useT();
  return (
    <section id="why" className={`${WRAP} scroll-mt-20 pt-20 sm:pt-40`}>
      <h2 className={`${H2} max-w-[22ch]`}>{t("landing.why.title")}</h2>
      <div className="mt-10 space-y-12 sm:mt-20 sm:space-y-28">
        <FeatureRow title="landing.why.templates.title" body="landing.why.templates.body" visual={<TemplateVisual />} />
        <FeatureRow title="landing.why.live.title" body="landing.why.live.body" visual={<LifecycleVisual />} flip />
        <FeatureRow title="landing.why.open.title" body="landing.why.open.body" visual={<CatalogVisual />} />
      </div>
    </section>
  );
}

/* ───────────────────────── Horizontes ───────────────────────── */

export function HorizonsSection() {
  const t = useT();
  return (
    <section id="horizons" className={`${WRAP} scroll-mt-20 pt-20 sm:pt-40`}>
      <h2 className={H2}>{t("landing.hz.title")}</h2>
      <div className="mt-8 grid gap-4 sm:mt-14 sm:gap-5 md:grid-cols-2">
        <div className="m-frame flex flex-col p-6 sm:p-8">
          <span className="inline-flex w-fit items-center gap-2 text-[13.5px] font-medium">
            <span className="size-2 rounded-full" style={{ background: "var(--success)", boxShadow: "0 0 0 4px color-mix(in oklab, var(--success) 22%, transparent)" }} />
            {t("landing.hz.self.badge")}
          </span>
          <h3 className="mt-5 text-[28px] font-semibold tracking-[-0.035em] sm:text-[34px]">{t("landing.hz.self.title")}</h3>
          <p className="m-lede mt-3 text-[16.5px] leading-relaxed text-foreground/85">{t("landing.hz.self.body")}</p>
          <p className="m-lede mt-4 text-[14px] leading-relaxed text-muted-foreground">{t("landing.hz.self.note")}</p>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
            <Link href="/get-started" className="m-btn m-btn-primary">
              {t("landing.cta.getStarted")}
            </Link>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="m-btn m-btn-ghost">
              <GithubIcon className="size-4" />
              {t("landing.cta.github")}
            </a>
          </div>
        </div>

        <div className="flex flex-col rounded-[28px] p-6 sm:p-8" style={{ boxShadow: "0 0 0 1px var(--border)", background: "color-mix(in oklab, var(--foreground) 3%, transparent)" }}>
          <span className="inline-flex w-fit items-center gap-2 text-[13.5px] font-medium text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: "var(--warning)" }} />
            {t("landing.hz.cloud.badge")}
          </span>
          <h3 className="mt-5 text-[28px] font-semibold tracking-[-0.035em] text-foreground/80 sm:text-[34px]">{t("landing.hz.cloud.title")}</h3>
          <p className="m-lede mt-3 text-[16.5px] leading-relaxed text-muted-foreground">{t("landing.hz.cloud.body")}</p>
          <p className="m-lede mt-4 text-[14px] leading-relaxed text-muted-foreground">{t("landing.hz.cloud.note")}</p>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Roadmap ───────────────────────── */

type Phase = "done" | "doing" | "next";
const ROADMAP: { phase: Phase; title: DictKey; items: DictKey[] }[] = [
  {
    phase: "done",
    title: "landing.rm.done",
    items: ["landing.rm.d1", "landing.rm.d2", "landing.rm.d3", "landing.rm.d4", "landing.rm.d5"],
  },
  { phase: "doing", title: "landing.rm.doing", items: ["landing.rm.g1", "landing.rm.g2"] },
  { phase: "next", title: "landing.rm.next", items: ["landing.rm.n1", "landing.rm.n3", "landing.rm.n2"] },
];
const A11Y = { done: "landing.rm.a11y.done", doing: "landing.rm.a11y.doing", next: "landing.rm.a11y.next" } as const;

function PhaseMarker({ phase }: { phase: Phase }) {
  if (phase === "done")
    return (
      <span className="grid size-6 place-items-center rounded-full text-white" style={{ background: "var(--success)" }}>
        <Check className="size-3.5" strokeWidth={3.2} />
      </span>
    );
  if (phase === "doing")
    return (
      <span className="grid size-6 place-items-center rounded-full" style={{ boxShadow: "0 0 0 2px var(--primary)", background: "var(--canvas)" }}>
        <span className="size-2 rounded-full bg-primary" />
      </span>
    );
  return <span className="block size-6 rounded-full" style={{ boxShadow: "0 0 0 2px var(--edge)", background: "var(--canvas)" }} />;
}

/** Marca do item (filho): menor que a do grupo e sempre centralizada na primeira linha do texto (leading-6). */
function ItemMark({ phase }: { phase: Phase }) {
  if (phase === "done") return <Check className="size-4" style={{ color: "var(--success)" }} strokeWidth={3} />;
  if (phase === "doing")
    return (
      <span className="grid size-4 place-items-center rounded-[5px]" style={{ boxShadow: "0 0 0 1.5px var(--primary)" }}>
        <span className="size-1.5 rounded-[2px] bg-primary" />
      </span>
    );
  return <span className="block size-4 rounded-[5px]" style={{ boxShadow: "0 0 0 1.5px var(--edge)" }} />;
}

export function RoadmapSection() {
  const t = useT();
  return (
    <section id="roadmap" className={`${WRAP} scroll-mt-20 pt-20 sm:pt-40`}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-20">
        <div>
          <h2 className={H2}>{t("landing.rm.title")}</h2>
          <p className="m-lede mt-5 text-[16.5px] leading-relaxed text-muted-foreground">{t("landing.rm.intro")}</p>
        </div>
        <ol>
          {ROADMAP.map((group, gi) => (
            <li key={group.phase} className="relative pb-10 pl-11 last:pb-0">
              {/* A linha passa pelo centro dos marcadores (x = 12px) e termina por baixo do marcador seguinte */}
              {gi < ROADMAP.length - 1 && <span aria-hidden className="absolute -bottom-1.5 left-[11px] top-8 w-0.5" style={{ background: "var(--border)" }} />}
              <span className="absolute left-0 top-0">
                <PhaseMarker phase={group.phase} />
              </span>
              <h3 className="text-[19px] font-semibold leading-6 tracking-[-0.025em]">{t(group.title)}</h3>
              <ul className="mt-3 space-y-1.5">
                {group.items.map((k) => (
                  <li key={k} className="flex gap-3 text-[16px] leading-6 text-foreground/90">
                    <span className="flex h-6 shrink-0 items-center">
                      <ItemMark phase={group.phase} />
                    </span>
                    <span>
                      <span className="sr-only">{t(A11Y[group.phase])}: </span>
                      {t(k)}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────────────────────── Fechamento, licença e rodapé ───────────────────────── */

export function ClosingSection() {
  const t = useT();
  return (
    <section className={`${WRAP} pt-20 sm:pt-40`}>
      <div className="m-frame flex flex-col items-start justify-between gap-8 p-7 sm:p-12 lg:flex-row lg:items-center">
        <h2 className="m-h2 max-w-[560px] text-[clamp(1.8rem,4vw,2.8rem)]">{t("landing.close.title")}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/get-started" className="m-btn m-btn-primary">
            {t("landing.cta.getStarted")}
          </Link>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="m-btn m-btn-ghost">
            <GithubIcon className="size-4" />
            {t("landing.cta.github")}
          </a>
        </div>
      </div>
    </section>
  );
}
