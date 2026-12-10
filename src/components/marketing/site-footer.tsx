"use client";

import { Logo } from "@/components/common/logo";
import { useT } from "@/lib/i18n/provider";
import { CLA_URL, GITHUB_URL, LICENSE_URL } from "./constants";

const WRAP = "mx-auto w-full max-w-[1180px] px-4 sm:px-8";

export function SiteFooter() {
  const t = useT();
  const link = "underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground";
  return (
    <footer className={`${WRAP} pb-10 pt-14 sm:pt-28`}>
      <div className="grid gap-6 border-t border-border pt-10 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-20">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{t("landing.lic.title")}</h2>
        <div>
          <p className="max-w-[640px] text-[15px] leading-relaxed text-muted-foreground">{t("landing.lic.body")}</p>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[14.5px] font-medium text-foreground/85">
            <a href={LICENSE_URL} target="_blank" rel="noopener noreferrer" className={link}>
              {t("landing.lic.license")}
            </a>
            <a href={CLA_URL} target="_blank" rel="noopener noreferrer" className={link}>
              {t("landing.lic.cla")}
            </a>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className={link}>
              {t("landing.nav.github")}
            </a>
          </p>
        </div>
      </div>
      <div className="mt-8 flex items-center gap-2.5 text-[13px] text-muted-foreground">
        <Logo className="size-4 text-foreground" />
        <span>{t("landing.footer.rights")}</span>
      </div>
    </footer>
  );
}
