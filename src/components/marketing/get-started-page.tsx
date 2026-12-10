"use client";

import { useState } from "react";
import NextLink from "next/link";
import { Check, Copy } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import type { DictKey } from "@/lib/i18n/dictionaries";
import { GITHUB_URL, GITHUB_WEB_URL } from "./constants";
import { GithubIcon } from "./github-icon";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

const API_URL = "http://localhost:5195";

interface Step {
  title: DictKey;
  body: DictKey;
  code?: string;
}

const STEPS: Step[] = [
  { title: "landing.gs.s1.title", body: "landing.gs.s1.body" },
  {
    title: "landing.gs.s2.title",
    body: "landing.gs.s2.body",
    code: `git clone ${GITHUB_URL}.git\ncd C7N\ndotnet run --project C7N.Api`,
  },
  {
    title: "landing.gs.s3.title",
    body: "landing.gs.s3.body",
    code: `git clone ${GITHUB_WEB_URL}.git\ncd C7N.Web\ncp .env.example .env.local   # NEXT_PUBLIC_API_URL=${API_URL}\nnpm install\nnpm run dev`,
  },
  { title: "landing.gs.s4.title", body: "landing.gs.s4.body" },
];

function CodeBlock({ code }: { code: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code.replace(/\s+#.*$/gm, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard indisponível: o usuário ainda pode selecionar o texto */
    }
  };
  return (
    <div className="relative mt-4 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)]">
      <pre className="m-code m-scroll overflow-x-auto p-4 pr-24 leading-[1.8] text-foreground">{code}</pre>
      <button
        type="button"
        onClick={copy}
        className="absolute right-2.5 top-2.5 flex h-8 items-center gap-1.5 rounded-lg bg-card px-2.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        {copied ? <Check className="size-3.5" style={{ color: "var(--success)" }} strokeWidth={3} /> : <Copy className="size-3.5" />}
        <span aria-live="polite">{copied ? t("landing.gs.copied") : t("landing.gs.copy")}</span>
      </button>
    </div>
  );
}

export function GetStartedPage() {
  const { locale, t } = useI18n();
  const link = "underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground";
  return (
    <>
      <SiteHeader />
      <main className="relative">
        <div aria-hidden className="m-aurora" style={{ height: 620 }} />
        <div className="relative mx-auto w-full max-w-[860px] px-4 pb-4 pt-8 sm:px-8 sm:pt-20">
          <NextLink href={`/${locale}`} className="text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground">
            {t("landing.gs.back")}
          </NextLink>
          <h1 className="m-display mt-6 text-[clamp(2.4rem,6.4vw,4rem)]">{t("landing.gs.title")}</h1>
          <p className="m-lede mt-5 max-w-[640px] text-[17px] leading-relaxed text-muted-foreground sm:text-[18px]">{t("landing.gs.intro")}</p>

          <ol className="mt-10 space-y-8 sm:mt-16 sm:space-y-12">
            {STEPS.map((step, i) => (
              <li key={step.title} className="grid grid-cols-[32px_1fr] gap-x-5">
                <span
                  className="grid size-8 place-items-center rounded-full text-[14px] font-semibold text-primary-foreground"
                  style={{ background: "linear-gradient(180deg, color-mix(in oklab, var(--primary) 82%, white), var(--primary))" }}
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h2 className="text-[21px] font-semibold leading-8 tracking-[-0.028em]">{t(step.title)}</h2>
                  <p className="m-lede mt-1.5 text-[16px] leading-relaxed text-muted-foreground">{t(step.body)}</p>
                  {step.code && <CodeBlock code={step.code} />}
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 rounded-3xl p-5 sm:p-8" style={{ boxShadow: "0 0 0 1px var(--border)", background: "color-mix(in oklab, var(--foreground) 3%, transparent)" }}>
            <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{t("landing.gs.note.title")}</h2>
            <p className="m-lede mt-2 text-[15px] leading-relaxed text-muted-foreground">{t("landing.gs.note.body")}</p>
          </div>

          <div className="mt-8 flex flex-col gap-3 text-[14.5px] font-medium text-foreground/85 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8">
            <span className="text-muted-foreground">{t("landing.gs.repos")}</span>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${link}`}>
              <GithubIcon className="size-4" />
              {t("landing.gs.repoEngine")}
            </a>
            <a href={GITHUB_WEB_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${link}`}>
              <GithubIcon className="size-4" />
              {t("landing.gs.repoWeb")}
            </a>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
