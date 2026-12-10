"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/provider";
import { useEditorStore } from "@/stores/editor";

/** Aparece quando exatamente uma conexão está selecionada. */
export function EdgeInspector() {
  const t = useT();
  const edge = useEditorStore((s) => {
    const sel = s.edges.filter((e) => e.selected);
    return sel.length === 1 ? sel[0] : null;
  });
  const names = useEditorStore((s) =>
    edge ? [s.nodes.find((n) => n.id === edge.source)?.data.name, s.nodes.find((n) => n.id === edge.target)?.data.name].join("\u0001") : "",
  );
  const deleteEdge = useEditorStore((s) => s.deleteEdge);
  if (!edge) return null;
  const [from, to] = names.split("\u0001");

  return (
    <div className="glass w-64 animate-[c7n-rise_200ms_var(--ease-spring)] rounded-2xl p-3.5 shadow-[var(--shadow-float)]">
      <div className="text-[13px] font-semibold">{t("edge.title")}</div>
      <p className="mb-3 mt-0.5 truncate text-[12px] text-muted-foreground">
        {from} → {to}
      </p>
      <Button variant="ghost" size="sm" className="w-full text-destructive hover:text-destructive" onClick={() => deleteEdge(edge.id)}>
        <Trash2 /> {t("edge.delete")}
      </Button>
    </div>
  );
}
