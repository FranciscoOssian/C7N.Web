import { create } from "zustand";
import type { XYPosition } from "@xyflow/react";

export interface QuickAddRequest {
  sourceNodeId?: string;
  sourceHandle?: string;
  /** posição (coordenadas do flow) onde o nó será criado */
  position?: XYPosition;
}

interface UiState {
  inspectorNodeId: string | null;
  quickAdd: QuickAddRequest | null;
  shortcutsOpen: boolean;
  historyOpen: boolean;
  noTriggerOpen: boolean;
  /** rota (com locale) que o usuário tentou abrir com alterações não salvas */
  pendingNav: string | null;

  openInspector: (id: string) => void;
  closeInspector: () => void;
  openQuickAdd: (req?: QuickAddRequest) => void;
  closeQuickAdd: () => void;
  setShortcutsOpen: (open: boolean) => void;
  setHistoryOpen: (open: boolean) => void;
  setNoTriggerOpen: (open: boolean) => void;
  setPendingNav: (path: string | null) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  inspectorNodeId: null,
  quickAdd: null,
  shortcutsOpen: false,
  historyOpen: false,
  noTriggerOpen: false,
  pendingNav: null,

  openInspector: (id) => set({ inspectorNodeId: id }),
  closeInspector: () => set({ inspectorNodeId: null }),
  openQuickAdd: (req = {}) => set({ quickAdd: req }),
  closeQuickAdd: () => set({ quickAdd: null }),
  setShortcutsOpen: (open) => set({ shortcutsOpen: open }),
  setHistoryOpen: (open) => set({ historyOpen: open }),
  setNoTriggerOpen: (open) => set({ noTriggerOpen: open }),
  setPendingNav: (path) => set({ pendingNav: path }),
}));

export const selectAnyDialogOpen = (s: UiState) =>
  !!s.inspectorNodeId || !!s.quickAdd || s.shortcutsOpen || s.historyOpen || s.noTriggerOpen || !!s.pendingNav;
