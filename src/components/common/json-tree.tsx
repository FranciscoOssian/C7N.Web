"use client";

import { useState } from "react";
import { ChevronRight, Copy } from "lucide-react";
import { cn, isPlainObject } from "@/lib/utils";

/**
 * Montagem do caminho usado em `<< path >>` (ex.: `body[0].title`, `matrix[0][1]`, `headers.Set-Cookie[0]`).
 */
export function buildPath(parent: string, key: string | number): string {
  if (typeof key === "number") return `${parent}[${key}]`;
  return parent ? `${parent}.${key}` : key;
}

interface Props {
  data: unknown;
  onCopyPath: (path: string) => void;
  defaultDepth?: number;
}

export function JsonTree({ data, onCopyPath, defaultDepth = 2 }: Props) {
  if (!isPlainObject(data) && !Array.isArray(data)) {
    return <Primitive value={data} />;
  }
  return (
    <div className="font-mono text-[12.5px] leading-6">
      <Entries value={data} path="" depth={0} defaultDepth={defaultDepth} onCopyPath={onCopyPath} />
    </div>
  );
}

function Primitive({ value }: { value: unknown }) {
  if (typeof value === "string")
    return <span className="break-all text-[var(--json-string)]">&quot;{value}&quot;</span>;
  if (typeof value === "number") return <span className="text-[var(--json-number)]">{value}</span>;
  if (typeof value === "boolean") return <span className="text-[var(--json-bool)]">{String(value)}</span>;
  return <span className="text-muted-foreground">{value === null || value === undefined ? "null" : String(value)}</span>;
}

function Entries({
  value,
  path,
  depth,
  defaultDepth,
  onCopyPath,
}: { value: object; path: string; depth: number; defaultDepth: number } & Pick<Props, "onCopyPath">) {
  const entries: [string | number, unknown][] = Array.isArray(value)
    ? value.map((v, i) => [i, v])
    : Object.entries(value);
  return (
    <>
      {entries.map(([k, v]) => (
        <Row key={String(k)} k={k} v={v} path={buildPath(path, k)} depth={depth} defaultDepth={defaultDepth} onCopyPath={onCopyPath} />
      ))}
    </>
  );
}

function Row({
  k,
  v,
  path,
  depth,
  defaultDepth,
  onCopyPath,
}: { k: string | number; v: unknown; path: string; depth: number; defaultDepth: number } & Pick<Props, "onCopyPath">) {
  const [open, setOpen] = useState(depth < defaultDepth);
  const nested = isPlainObject(v) || Array.isArray(v);
  const count = nested ? (Array.isArray(v) ? v.length : Object.keys(v as object).length) : 0;

  return (
    <div>
      <div
        className={cn("group flex items-start gap-1 rounded-md px-1 hover:bg-accent", !nested && "cursor-pointer")}
        style={{ paddingLeft: depth * 14 + 4 }}
        onClick={!nested ? () => onCopyPath(path) : undefined}
      >
        {nested ? (
          <button type="button" onClick={() => setOpen((o) => !o)} className="mt-1.5 shrink-0 text-muted-foreground" aria-label="toggle">
            <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
          </button>
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        <span className="shrink-0 text-foreground">{typeof k === "number" ? k : k}</span>
        <span className="shrink-0 text-muted-foreground">:</span>
        {nested ? (
          <span className="text-muted-foreground">{Array.isArray(v) ? `[${count}]` : `{${count}}`}</span>
        ) : (
          <Primitive value={v} />
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCopyPath(path);
          }}
          title={`<< ${path} >>`}
          className="ml-auto mt-1 shrink-0 rounded p-0.5 text-muted-foreground opacity-0 hover:bg-accent hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Copy className="size-3.5" />
        </button>
      </div>
      {nested && open && (
        <Entries value={v as object} path={path} depth={depth + 1} defaultDepth={defaultDepth} onCopyPath={onCopyPath} />
      )}
    </div>
  );
}
