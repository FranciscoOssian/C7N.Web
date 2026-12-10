"use client";

import { useT } from "@/lib/i18n/provider";
import { Link } from "@/lib/i18n/link";
import { GITHUB_URL } from "./constants";
import { FlowStage } from "./flow-stage";
import { GithubIcon } from "./github-icon";
import { SiteHeader } from "./site-header";
import { ClosingSection, HorizonsSection, LabSection, RoadmapSection, WhySection } from "./sections";
import { SiteFooter } from "./site-footer";

function Hero() {
  const t = useT();
  return (
    <section className="relative">
      <div aria-hidden className="m-aurora" />
      <div className="relative mx-auto w-full max-w-[1180px] px-4 pt-8 sm:px-8 sm:pt-24">
        <div className="m-hero-in max-w-[900px]">
          <a
            href="#horizons"
            className="inline-flex items-center gap-2.5 rounded-full bg-[color-mix(in_oklab,var(--card)_70%,transparent)] py-1.5 pl-3 pr-4 text-[13.5px] font-medium text-foreground/85 transition-colors hover:text-foreground"
            style={{ boxShadow: "0 0 0 1px var(--border)" }}
          >
            <span className="size-2 rounded-full" style={{ background: "var(--success)", boxShadow: "0 0 0 3px color-mix(in oklab, var(--success) 22%, transparent)" }} />
            {t("landing.hero.badge")}
          </a>
          <h1 className="m-display mt-6 text-[clamp(2.4rem,7.4vw,5rem)]">{t("landing.hero.title")}</h1>
          <p className="m-lede mt-6 max-w-[640px] text-[17px] leading-relaxed text-muted-foreground sm:text-[19px]">{t("landing.hero.subtitle")}</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/get-started" className="m-btn m-btn-primary">
              {t("landing.cta.getStarted")}
            </Link>
            <a href="#playground" className="m-btn m-btn-ghost">
              {t("landing.cta.playground")}
            </a>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[46px] items-center gap-2 px-3 text-[15px] font-medium text-foreground/75 transition-colors hover:text-foreground"
            >
              <GithubIcon className="size-4" />
              {t("landing.cta.github")}
            </a>
          </div>
        </div>
        <div className="mt-10 sm:mt-16">
          <FlowStage />
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <LabSection />
        <WhySection />
        <HorizonsSection />
        <RoadmapSection />
        <ClosingSection />
      </main>
      <SiteFooter />
    </>
  );
}
