"use client";

import { useCallback, useEffect, useState } from "react";

/** Booleano salvo no localStorage (ex.: sidebar recolhida). Lê após montar para não quebrar a hidratação. */
export function usePersistentBool(key: string, defaultValue: () => boolean) {
  const [value, setValue] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      setValue(raw === null ? defaultValue() : raw === "1");
    } catch {
      /* localStorage indisponível */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setValue((prev) => {
        const v = typeof next === "function" ? next(prev) : next;
        try {
          localStorage.setItem(key, v ? "1" : "0");
        } catch {
          /* ignore */
        }
        return v;
      });
    },
    [key],
  );

  return [value, set] as const;
}
