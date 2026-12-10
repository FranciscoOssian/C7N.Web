"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/provider";
import { useEditorStore } from "@/stores/editor";
import { selectAnyDialogOpen, useUiStore } from "@/stores/ui";
import { useWorkflowActions } from "./use-workflow-actions";

/** Atalhos globais do editor (Delete/Backspace, Shift+clique e Espaço+arrastar ficam por conta do React Flow). */
export function useEditorShortcuts() {
  const t = useT();
  const { save, execute } = useWorkflowActions();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ignora eventos sintéticos sem `key` (ex.: autofill/autocomplete do navegador) e composição IME.
      if (e.isComposing || typeof e.key !== "string" || !e.key) return;
      const el = e.target instanceof Element ? e.target : null;
      const typing =
        !!el?.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") ||
        (el instanceof HTMLElement && el.isContentEditable);
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const st = useEditorStore.getState();

      if (mod && key === "s") {
        e.preventDefault();
        void save();
        return;
      }
      if (typing || selectAnyDialogOpen(useUiStore.getState())) return;

      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
      } else if (mod && key === "y") {
        e.preventDefault();
        st.redo();
      } else if (mod && key === "c") {
        const n = st.copySelection();
        if (n) toast(t("toast.copied", { count: n }));
      } else if (mod && key === "v") {
        e.preventDefault();
        st.paste();
      } else if (mod && key === "d") {
        e.preventDefault();
        st.duplicateNodes(st.nodes.filter((n) => n.selected).map((n) => n.id));
      } else if (mod && key === "a") {
        e.preventDefault();
        st.selectAll();
      } else if (mod && e.key === "Enter") {
        e.preventDefault();
        void execute();
      } else if (e.key === "?") {
        useUiStore.getState().setShortcutsOpen(true);
      } else if (!mod && !e.altKey && key === "n") {
        e.preventDefault();
        useUiStore.getState().openQuickAdd({});
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save, execute, t]);
}
