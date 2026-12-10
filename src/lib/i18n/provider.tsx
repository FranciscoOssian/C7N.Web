"use client";

import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { dictionaries, type DictKey } from "./dictionaries";
import type { Locale } from "./config";

export type TFn = (key: DictKey, vars?: Record<string, string | number>) => string;

interface I18nValue {
  locale: Locale;
  t: TFn;
}

const Ctx = createContext<I18nValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const dict = dictionaries[locale];
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const t = useCallback<TFn>(
    (key, vars) => {
      let out: string = dict[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
      return out;
    },
    [dict],
  );
  const value = useMemo(() => ({ locale, t }), [locale, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside <I18nProvider>");
  return v;
}

export const useT = () => useI18n().t;

/** Prefixa o idioma atual: lp("/workflows/x") → "/pt-BR/workflows/x". */
export function useLocalePath() {
  const { locale } = useI18n();
  return useCallback((path: string) => `/${locale}${path === "/" ? "" : path}`, [locale]);
}
