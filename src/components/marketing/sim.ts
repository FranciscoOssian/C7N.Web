"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

/** Sinal interno para abortar uma simulação em andamento (não é erro). */
export const CANCEL = Symbol("c7n-cancel");

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(REDUCED_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** Largura do elemento em px (0 até medir). Usada para escolher o layout horizontal ou vertical. */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    setWidth(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Chama `cb` uma única vez quando o elemento entra na tela. */
export function useOnceInView(ref: RefObject<HTMLElement | null>, cb: () => void, threshold = 0.45) {
  const cbRef = useRef(cb);
  useEffect(() => {
    cbRef.current = cb;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          io.disconnect();
          cbRef.current();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold]);
}

export interface TokenSpec {
  id: number;
  edgeId: string;
  duration: number;
  color: string;
}

/**
 * Pequeno "relógio" de simulação: espera cancelável (`wait`) e tokens que viajam por uma conexão (`fly`).
 * Cada execução recebe uma geração (`begin`); ao iniciar outra, as promessas pendentes da anterior rejeitam com CANCEL.
 */
export function useTokenSim() {
  const reduced = useReducedMotion();
  const gen = useRef(0);
  const nextId = useRef(0);
  const resolvers = useRef(new Map<number, () => void>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const [tokens, setTokens] = useState<TokenSpec[]>([]);

  const begin = useCallback(() => {
    gen.current += 1;
    timers.current.forEach(clearTimeout);
    timers.current.clear();
    const pending = [...resolvers.current.values()];
    resolvers.current.clear();
    setTokens([]);
    pending.forEach((fn) => fn());
    return gen.current;
  }, []);

  useEffect(() => {
    const t = timers.current;
    return () => {
      gen.current += 1;
      t.forEach(clearTimeout);
    };
  }, []);

  const alive = useCallback((g: number) => gen.current === g, []);

  const wait = useCallback(
    (g: number, ms: number) =>
      new Promise<void>((resolve, reject) => {
        const t = setTimeout(
          () => {
            timers.current.delete(t);
            if (gen.current === g) resolve();
            else reject(CANCEL);
          },
          reduced ? Math.min(ms, 140) : ms,
        );
        timers.current.add(t);
      }),
    [reduced],
  );

  const fly = useCallback(
    (g: number, edgeId: string, duration: number, color: string) =>
      new Promise<void>((resolve, reject) => {
        if (gen.current !== g) return reject(CANCEL);
        const id = nextId.current++;
        resolvers.current.set(id, () => (gen.current === g ? resolve() : reject(CANCEL)));
        setTokens((prev) => [...prev, { id, edgeId, duration, color }]);
      }),
    [],
  );

  const finishToken = useCallback((id: number) => {
    setTokens((prev) => prev.filter((t) => t.id !== id));
    const fn = resolvers.current.get(id);
    resolvers.current.delete(id);
    fn?.();
  }, []);

  return { reduced, tokens, begin, alive, wait, fly, finishToken };
}
