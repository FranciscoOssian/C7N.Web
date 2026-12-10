"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Logo } from "@/components/common/logo";
import { LOCALE_COOKIE, locales, type Locale } from "@/lib/i18n/config";
import { Link } from "@/lib/i18n/link";
import { useI18n } from "@/lib/i18n/provider";
import { GITHUB_URL } from "./constants";
import { GithubIcon } from "./github-icon";

const LOCALE_SHORT: Record<Locale, string> = { en: "EN", "pt-BR": "PT-BR" };
const NEXT_THEME = { system: "light", light: "dark", dark: "system" } as const;

/** Alternador de tema próprio da landing: um botão que percorre sistema, claro e escuro. */
function ThemeSwitch() {
  const { t } = useI18n();
  const { theme = "system", setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const current = (mounted ? theme : "system") as keyof typeof NEXT_THEME;
  const Icon = current === "dark" ? Moon : current === "light" ? Sun : Monitor;
  const label = `${t("theme.label")}: ${t(`theme.${current}`)}`;
  return (
    <button
      type="button"
      onClick={() => setTheme(NEXT_THEME[current])}
      aria-label={label}
      title={label}
      className="grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      <Icon className="size-[18px]" />
    </button>
  );
}

function LocalePill() {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const rest = pathname.replace(/^\/[^/]+/, "");
  return (
    <div role="group" aria-label={t("locale.label")} className="flex items-center rounded-full bg-secondary p-0.5 text-[12.5px] font-semibold">
      {locales.map((l) => {
        const active = l === locale;
        return (
          <NextLink
            key={l}
            href={`/${l}${rest}`}
            scroll={false}
            hrefLang={l}
            onClick={() => {
              document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
            }}
            aria-current={active ? "true" : undefined}
            className="grid h-8 min-w-9 place-items-center rounded-full px-2.5 transition-colors"
            style={
              active
                ? { background: "var(--card)", color: "var(--foreground)", boxShadow: "var(--shadow-card)" }
                : { color: "var(--muted-foreground)" }
            }
          >
            {LOCALE_SHORT[l]}
          </NextLink>
        );
      })}
    </div>
  );
}

export function SiteHeader() {
  const { locale, t } = useI18n();
  const nav = "transition-colors hover:text-foreground";
  return (
    <header className="m-header sticky top-0 z-30">
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-8">
        <div className="flex items-center gap-9">
          <NextLink href={`/${locale}`} aria-label={t("landing.nav.home")} className="flex items-center gap-2.5">
            <Logo className="size-6" />
            <span className="text-[17px] font-semibold tracking-[-0.03em]">C7N</span>
          </NextLink>
          <nav className="hidden items-center gap-7 text-[14px] font-medium text-muted-foreground md:flex">
            <NextLink href={`/${locale}#playground`} className={nav}>
              {t("landing.nav.playground")}
            </NextLink>
            <NextLink href={`/${locale}#lab`} className={nav}>
              {t("landing.nav.why")}
            </NextLink>
            <NextLink href={`/${locale}#roadmap`} className={nav}>
              {t("landing.nav.roadmap")}
            </NextLink>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className={`${nav} inline-flex items-center gap-1.5`}>
              <GithubIcon className="size-3.5" />
              {t("landing.nav.github")}
            </a>
          </nav>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LocalePill />
          <ThemeSwitch />
          <Link href="/get-started" className="m-btn m-btn-primary m-btn-sm">
            {t("landing.nav.getStarted")}
          </Link>
        </div>
      </div>
    </header>
  );
}
