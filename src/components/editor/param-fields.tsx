"use client";

import { useEffect, useRef, useState } from "react";
import { Braces, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { ParameterDefinition } from "@/lib/api/types";
import { useT } from "@/lib/i18n/provider";
import { humanizeParam, numberConfig } from "@/lib/node-meta";
import { cn, isPlainObject } from "@/lib/utils";
import { randomId } from "@/lib/id";
import { findPlaceholders } from "@/lib/workflow-io";

/** Mapas string→string no C# (Dictionary<string,string>): os valores nunca podem virar número/objeto. */
const STRING_MAP_PARAMS = new Set(["headers", "queryParameters"]);
const MULTILINE_PARAMS = new Set(["body"]);

export function ParamField({
  def,
  value,
  nodeType,
  parameters,
  onChange,
}: {
  def: ParameterDefinition;
  value: unknown;
  nodeType?: string;
  parameters?: Record<string, unknown>;
  onChange: (v: unknown) => void;
}) {
  const t = useT();
  const label = humanizeParam(def.name);
  const id = `param-${def.name}`;
  const isHttp = nodeType === "HttpRequestNode";
  const httpMethod = typeof parameters?.method === "string" && parameters.method ? parameters.method : "GET";
  const ignoredForGet = isHttp && def.name === "body" && httpMethod === "GET";

  let control: React.ReactNode;
  let placeholders: string[] = [];

  switch (def.type) {
    case "Number":
      control = <NumberField id={id} name={def.name} value={value} onChange={onChange} />;
      break;
    case "Boolean":
      control = <Switch id={id} checked={value === true} onCheckedChange={onChange} aria-label={label} />;
      break;
    case "Options":
      control = (
        <Select id={id} value={value == null ? "" : String(value)} onChange={(e) => onChange(e.target.value)}>
          {value == null && <option value="">—</option>}
          {(def.options ?? []).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
      );
      break;
    case "Json":
      placeholders = findPlaceholders(JSON.stringify(value ?? {}));
      control = (
        <>
          <JsonField id={id} value={value} onChange={onChange} stringValues={STRING_MAP_PARAMS.has(def.name)} />
          {isHttp && def.name === "headers" && (
            <p className="text-[11px] text-muted-foreground">{t("param.headersUserAgentHint")}</p>
          )}
        </>
      );
      break;
    default: {
      const text = typeof value === "string" ? value : value == null ? "" : JSON.stringify(value);
      placeholders = findPlaceholders(text);
      control = MULTILINE_PARAMS.has(def.name) ? (
        <BodyField id={id} text={text} onChange={onChange} highlight={placeholders.length > 0} ignoredForGet={ignoredForGet} />
      ) : (
        <Input
          id={id}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          className={cn("font-mono text-[13px]", placeholders.length > 0 && "bg-primary/8 ring-1 ring-primary/40")}
        />
      );
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} title={def.name} className="text-[13px] font-medium">
        {label}
      </label>
      {control}
      <PlaceholderChips items={placeholders} />
    </div>
  );
}

/** Destaca visualmente os `<< ... >>` usados no campo. */
function PlaceholderChips({ items }: { items: string[] }) {
  const t = useT();
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[12px] text-muted-foreground">{t("param.uses")}</span>
      {[...new Set(items)].map((p) => (
        <code key={p} className="rounded-md bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] text-primary">
          {`<< ${p} >>`}
        </code>
      ))}
    </div>
  );
}

/* ---------------------------------- Number --------------------------------- */

function NumberField({
  id,
  name,
  value,
  onChange,
}: {
  id: string;
  name: string;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const t = useT();
  const cfg = numberConfig(name);
  const external = typeof value === "number" ? String(value) : "";
  const [text, setText] = useState(external);
  const lastEmitted = useRef<unknown>(value);

  // undo/redo ou import mudaram o valor por fora
  useEffect(() => {
    if (value !== lastEmitted.current) {
      lastEmitted.current = value;
      setText(external);
    }
  }, [value, external]);

  const parsed = text.trim() === "" ? undefined : Number(text);
  const invalid =
    cfg?.min !== undefined && parsed !== undefined && (!Number.isFinite(parsed) || parsed < cfg.min);

  return (
    <>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={cfg?.min}
        step={1}
        value={text}
        aria-invalid={invalid || undefined}
        placeholder={cfg?.placeholder === undefined ? "" : String(cfg.placeholder)}
        className={cn(invalid && "ring-1 ring-destructive/60")}
        onChange={(e) => {
          const raw = e.target.value;
          setText(raw);
          if (raw.trim() === "") {
            // Campo limpo omite a chave (ex.: timeout nulo/omitido usa o padrão 30s no backend).
            lastEmitted.current = undefined;
            onChange(undefined);
            return;
          }
          const n = Number(raw);
          if (Number.isFinite(n)) {
            const clean = cfg?.integer ? Math.trunc(n) : n;
            if (cfg?.min === undefined || clean >= cfg.min) {
              lastEmitted.current = clean;
              onChange(clean);
            }
          }
        }}
        onBlur={() => {
          if (text.trim() === "") {
            setText("");
            if (value !== undefined) {
              lastEmitted.current = undefined;
              onChange(undefined);
            }
            return;
          }
          const n = Number(text);
          if (!Number.isFinite(n)) {
            lastEmitted.current = undefined;
            onChange(undefined);
            setText("");
            return;
          }
          let clean = cfg?.integer ? Math.trunc(n) : n;
          if (cfg?.min !== undefined && clean < cfg.min) clean = cfg.min;
          lastEmitted.current = clean;
          onChange(clean);
          setText(String(clean));
        }}
      />
      {invalid && cfg?.min !== undefined && (
        <p className="text-[11px] text-destructive">{t("param.minNumber", { min: cfg.min })}</p>
      )}
    </>
  );
}

/* ----------------------------------- Body ---------------------------------- */

function jsonState(text: string): "empty" | "valid" | "invalid" {
  if (!text.trim()) return "empty";
  try {
    // placeholders contam como valores válidos (dentro ou fora de aspas)
    JSON.parse(text.replace(/<<\s*[^<>]+?\s*>>/g, "0"));
    return "valid";
  } catch {
    return "invalid";
  }
}

function BodyField({
  id,
  text,
  onChange,
  highlight,
  ignoredForGet,
}: {
  id: string;
  text: string;
  onChange: (v: unknown) => void;
  highlight: boolean;
  ignoredForGet?: boolean;
}) {
  const t = useT();
  const state = jsonState(text);
  const canFormat = state === "valid" && !highlight;
  return (
    <>
      <Textarea
        id={id}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        className={cn("min-h-32", highlight && "bg-primary/8 ring-1 ring-primary/40", ignoredForGet && "opacity-70")}
      />
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className={cn(ignoredForGet ? (state === "empty" ? "text-muted-foreground" : "text-warning") : state === "invalid" ? "text-warning" : "text-muted-foreground")}>
          {ignoredForGet
            ? t("param.bodyIgnoredForGet")
            : state === "valid"
              ? t("param.jsonValid")
              : state === "invalid"
                ? t("param.jsonInvalid")
                : t("param.optional")}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-[11px]"
          disabled={!canFormat}
          onClick={() => onChange(JSON.stringify(JSON.parse(text), null, 2))}
        >
          <Braces className="size-3" /> {t("param.format")}
        </Button>
      </div>
    </>
  );
}

/* ----------------------------------- Json ---------------------------------- */

interface Row {
  id: string;
  key: string;
  value: string;
}

const display = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));
const toRows = (obj: Record<string, unknown>): Row[] =>
  Object.entries(obj).map(([key, v]) => ({ id: randomId(6), key, value: display(v) }));

/** Em `values` (SetNode) `123`/`true`/`{...}` viram tipos JSON; texto comum e `<< ... >>` continuam strings. */
function smartParse(text: string): unknown {
  const s = text.trim();
  if (/^(-?\d+(\.\d+)?|true|false|null)$/.test(s) || /^[[{"]/.test(s)) {
    try {
      return JSON.parse(s);
    } catch {
      return text;
    }
  }
  return text;
}

function rowsToObject(rows: Row[], stringValues: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const r of rows) {
    if (!r.key.trim()) continue;
    out[r.key] = stringValues ? r.value : smartParse(r.value);
  }
  return out;
}

function JsonField({
  id,
  value,
  onChange,
  stringValues,
}: {
  id: string;
  value: unknown;
  onChange: (v: unknown) => void;
  stringValues: boolean;
}) {
  const t = useT();
  const obj = isPlainObject(value) ? value : {};
  const [mode, setMode] = useState<"visual" | "raw">("visual");
  const [rows, setRows] = useState<Row[]>(() => toRows(obj));
  const [raw, setRaw] = useState(() => JSON.stringify(obj, null, 2));
  const [rawError, setRawError] = useState(false);
  const lastEmitted = useRef(JSON.stringify(obj));

  // undo/redo/import
  useEffect(() => {
    const cur = JSON.stringify(obj);
    if (cur !== lastEmitted.current) {
      lastEmitted.current = cur;
      setRows(toRows(obj));
      setRaw(JSON.stringify(obj, null, 2));
      setRawError(false);
    }
  }, [obj]);

  const emit = (next: Record<string, unknown>) => {
    lastEmitted.current = JSON.stringify(next);
    onChange(next);
  };
  const updateRows = (next: Row[]) => {
    setRows(next);
    const o = rowsToObject(next, stringValues);
    setRaw(JSON.stringify(o, null, 2));
    emit(o);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <div className="inline-flex rounded-lg bg-secondary p-0.5 text-[11.5px]" role="tablist">
          {(["visual", "raw"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={cn("rounded-md px-2.5 py-0.5", mode === m ? "bg-card font-medium shadow-sm" : "text-muted-foreground")}
            >
              {m === "visual" ? t("param.visual") : "JSON"}
            </button>
          ))}
        </div>
      </div>

      {mode === "visual" ? (
        <div id={id} className="flex flex-col gap-1.5">
          {rows.length === 0 && <p className="text-xs text-muted-foreground">{t("param.noEntries")}</p>}
          {rows.map((r) => (
            <div key={r.id} className="flex items-center gap-1.5">
              <Input
                value={r.key}
                placeholder={t("param.key")}
                spellCheck={false}
                className="w-2/5 font-mono text-[13px]"
                onChange={(e) => updateRows(rows.map((x) => (x.id === r.id ? { ...x, key: e.target.value } : x)))}
              />
              <Input
                value={r.value}
                placeholder={t("param.value")}
                spellCheck={false}
                className={cn("flex-1 font-mono text-[13px]", findPlaceholders(r.value).length > 0 && "bg-primary/8 ring-1 ring-primary/40")}
                onChange={(e) => updateRows(rows.map((x) => (x.id === r.id ? { ...x, value: e.target.value } : x)))}
              />
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("common.delete")}
                onClick={() => updateRows(rows.filter((x) => x.id !== r.id))}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => updateRows([...rows, { id: randomId(6), key: "", value: "" }])}
          >
            <Plus /> {t("param.addEntry")}
          </Button>
        </div>
      ) : (
        <>
          <Textarea
            id={id}
            value={raw}
            spellCheck={false}
            className={cn("min-h-32", rawError && "border-destructive")}
            onChange={(e) => {
              setRaw(e.target.value);
              try {
                const parsed = JSON.parse(e.target.value || "{}");
                if (!isPlainObject(parsed)) throw new Error("not an object");
                setRawError(false);
                setRows(toRows(parsed));
                emit(parsed);
              } catch {
                setRawError(true);
              }
            }}
          />
          {rawError && <p className="text-[11px] text-destructive">{t("param.jsonInvalidObject")}</p>}
        </>
      )}
    </div>
  );
}
