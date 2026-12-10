"use client";

import { useCallback } from "react";
import { useReactFlow } from "@xyflow/react";
import { useNodeCatalog } from "@/lib/api/hooks";
import { NODE_H, NODE_W } from "@/lib/layout";
import { useEditorStore, type AddNodeArgs } from "@/stores/editor";

/** Cria um nó a partir do catálogo; sem posição, usa o centro da viewport (desviando de outros nós). */
export function useAddNode() {
  const rf = useReactFlow();
  const catalog = useNodeCatalog().data;

  return useCallback(
    (type: string, opts: Pick<AddNodeArgs, "position" | "connectFrom"> = {}) => {
      const def = catalog?.find((d) => d.type === type);
      let near: AddNodeArgs["near"];
      if (!opts.position && !opts.connectFrom) {
        const r = document.querySelector(".react-flow")?.getBoundingClientRect();
        const c = rf.screenToFlowPosition({
          x: r ? r.left + r.width / 2 : window.innerWidth / 2,
          y: r ? r.top + r.height / 2 : window.innerHeight / 2,
        });
        near = { x: c.x - NODE_W / 2, y: c.y - NODE_H / 2 };
      }
      return useEditorStore.getState().addNode({ type, def, near, ...opts });
    },
    [rf, catalog],
  );
}
