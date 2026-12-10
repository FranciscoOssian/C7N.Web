"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useLocalePath } from "@/lib/i18n/provider";
import { useEditorStore } from "@/stores/editor";
import { useUiStore } from "@/stores/ui";

/**
 * Navegação interna protegida: com alterações não salvas abre o modal de confirmação
 * em vez de navegar (o fechamento/recarga da aba é coberto por `beforeunload`).
 */
export function useGuardedNavigate() {
  const router = useRouter();
  const lp = useLocalePath();

  const goFull = useCallback(
    (fullPath: string) => {
      if (useEditorStore.getState().dirty) useUiStore.getState().setPendingNav(fullPath);
      else router.push(fullPath);
    },
    [router],
  );
  const go = useCallback((path: string) => goFull(lp(path)), [goFull, lp]);
  return { go, goFull };
}
