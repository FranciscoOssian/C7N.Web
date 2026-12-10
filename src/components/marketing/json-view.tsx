import { Fragment } from "react";

const COLOR = {
  string: "var(--json-string)",
  number: "var(--json-number)",
  boolean: "var(--json-bool)",
};

export function typeOf(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

function node(v: unknown, depth: number): React.ReactNode {
  const pad = "  ".repeat(depth + 1);
  const end = "  ".repeat(depth);
  if (v === null) return <span className="text-muted-foreground">null</span>;
  if (typeof v === "string") return <span style={{ color: COLOR.string }}>{JSON.stringify(v)}</span>;
  if (typeof v === "number") return <span style={{ color: COLOR.number }}>{String(v)}</span>;
  if (typeof v === "boolean") return <span style={{ color: COLOR.boolean }}>{String(v)}</span>;
  if (Array.isArray(v)) {
    if (v.length === 0) return "[]";
    return (
      <>
        {"[\n"}
        {v.map((item, i) => (
          <Fragment key={i}>
            {pad}
            {node(item, depth + 1)}
            {i < v.length - 1 ? ",\n" : "\n"}
          </Fragment>
        ))}
        {end}]
      </>
    );
  }
  const entries = Object.entries(v as Record<string, unknown>);
  if (entries.length === 0) return "{}";
  return (
    <>
      {"{\n"}
      {entries.map(([k, val], i) => (
        <Fragment key={k}>
          {pad}
          <span className="text-foreground">{JSON.stringify(k)}</span>
          {": "}
          {node(val, depth + 1)}
          {i < entries.length - 1 ? ",\n" : "\n"}
        </Fragment>
      ))}
      {end}
      {"}"}
    </>
  );
}

export function JsonView({ value }: { value: unknown }) {
  return <pre className="m-code m-scroll whitespace-pre-wrap break-words leading-[1.65] text-muted-foreground">{node(value, 0)}</pre>;
}
