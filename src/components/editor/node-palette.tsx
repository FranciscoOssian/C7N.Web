"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNodeCatalog } from "@/lib/api/hooks";
import type { NodeDefinition } from "@/lib/api/types";
import type { DictKey } from "@/lib/i18n/dictionaries";
import { useT } from "@/lib/i18n/provider";
import { CATEGORY_ORDER, getNodeUi, type NodeCategory } from "@/lib/node-meta";
import { cn } from "@/lib/utils";

export const DRAG_MIME = "application/c7n-node";

/** Ícone no estilo "app icon" do iOS: glifo branco sobre cor sólida com leve degradê. */
export function NodeIconTile({ type, className }: { type: string; className?: string }) {
  const ui = getNodeUi(type);
  const Icon = ui.icon;
  return (
    <span
      className={cn("flex size-8 shrink-0 items-center justify-center rounded-[10px] text-white", className)}
      style={{
        background: `linear-gradient(180deg, color-mix(in oklab, var(${ui.colorVar}) 80%, white), var(${ui.colorVar}))`,
        boxShadow: "inset 0 0.5px 0 rgb(255 255 255 / 0.45), 0 1px 2px rgb(0 0 0 / 0.18)",
      }}
    >
      <Icon className="size-[55%]" strokeWidth={2.25} />
    </span>
  );
}

/**
 * Paleta dinâmica (GET /nodes) agrupada por categoria (só no front).
 * `spotlight`: campo grande + navegação por teclado (↑ ↓ Enter), usado no "+" rápido.
 */
export function NodePalette({
  onPick,
  draggable,
  filter,
  autoFocus,
  variant = "sidebar",
}: {
  onPick: (type: string) => void;
  draggable?: boolean;
  filter?: (d: NodeDefinition) => boolean;
  autoFocus?: boolean;
  variant?: "sidebar" | "spotlight";
}) {
  const t = useT();
  const { data, isLoading, error, refetch } = useNodeCatalog();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const spot = variant === "spotlight";

  const descriptionOf = (type: string) => {
    const key = `nodedesc.${type}` as DictKey;
    const text = t(key);
    return text === key ? type : text;
  };

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const byCat = new Map<NodeCategory, NodeDefinition[]>();
    for (const d of data ?? []) {
      if (filter && !filter(d)) continue;
      const ui = getNodeUi(d.type);
      if (needle && !ui.label.toLowerCase().includes(needle) && !d.type.toLowerCase().includes(needle)) continue;
      byCat.set(ui.category, [...(byCat.get(ui.category) ?? []), d]);
    }
    return CATEGORY_ORDER.filter((c) => byCat.has(c)).map((c) => ({ category: c, items: byCat.get(c)! }));
  }, [data, q, filter]);

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    if (spot) document.getElementById(`palette-item-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, spot]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && flat[active]) {
      onPick(flat[active].type);
    }
  };

  let index = -1;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={cn("relative", spot ? "border-b" : "mb-3")}>
        <Search
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
            spot ? "left-5 size-5" : "left-2.5 size-3.5",
          )}
        />
        <Input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t("palette.search")}
          aria-label={t("palette.search")}
          className={cn(
            spot
              ? "h-14 rounded-none bg-transparent pl-14 text-[18px] focus-visible:bg-transparent focus-visible:ring-0"
              : "h-8 rounded-lg pl-8 text-[13px]",
          )}
        />
      </div>

      <div className={cn("min-h-0 flex-1 overflow-y-auto", spot ? "max-h-[min(52vh,380px)] p-2" : "-mx-1 px-1")}>
        {isLoading ? (
          <p className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> {t("common.loading")}
          </p>
        ) : error ? (
          <div className="p-3 text-sm">
            <p className="text-destructive">{t("palette.loadFailed")}</p>
            <Button variant="secondary" size="sm" className="mt-2" onClick={() => refetch()}>
              {t("common.retry")}
            </Button>
          </div>
        ) : groups.length === 0 ? (
          <p className="p-3 text-sm text-muted-foreground">{t("palette.noResults")}</p>
        ) : (
          groups.map((g) => (
            <section key={g.category} className="mb-2">
              <h3 className="px-2.5 pb-1 pt-2 text-[11px] font-semibold text-muted-foreground">
                {t(`category.${g.category}` as DictKey)}
              </h3>
              <ul className="flex flex-col">
                {g.items.map((d) => {
                  index += 1;
                  const i = index;
                  const isActive = spot && i === active;
                  return (
                    <li key={d.type}>
                      <button
                        id={`palette-item-${i}`}
                        type="button"
                        draggable={draggable}
                        onMouseMove={() => spot && setActive(i)}
                        onDragStart={(e) => {
                          e.dataTransfer.setData(DRAG_MIME, d.type);
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        onClick={() => onPick(d.type)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors",
                          isActive ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                          draggable && "cursor-grab active:cursor-grabbing",
                        )}
                      >
                        <NodeIconTile type={d.type} className={spot ? "size-9" : "size-8"} />
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-medium leading-tight">{getNodeUi(d.type).label}</span>
                          <span
                            className={cn("block truncate text-[12px] leading-snug", isActive ? "text-primary-foreground/80" : "text-muted-foreground")}
                            title={d.type}
                          >
                            {descriptionOf(d.type)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>

      {spot && (
        <div className="flex items-center gap-4 border-t px-5 py-2.5 text-[11.5px] text-muted-foreground">
          <span>↑↓ {t("palette.kbNavigate")}</span>
          <span>↵ {t("palette.kbAdd")}</span>
          <span>esc {t("palette.kbClose")}</span>
        </div>
      )}
    </div>
  );
}
