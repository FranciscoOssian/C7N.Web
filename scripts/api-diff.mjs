#!/usr/bin/env node
/**
 * Structural diff between two OpenAPI documents, grouped so a front-end dev can see what to update.
 *
 *   npm run api:diff                                  # previous snapshot vs current snapshot
 *   node scripts/api-diff.mjs old.json new.json       # any two files
 */
import { readFileSync } from "node:fs";

const [a = "docs/api/openapi.v1.previous.json", b = "docs/api/openapi.v1.json"] = process.argv.slice(2);
const load = (f) => JSON.parse(readFileSync(f, "utf8"));

function flatten(value, prefix = "", out = {}) {
  if (value !== null && typeof value === "object") {
    const entries = Array.isArray(value) ? value.map((v, i) => [i, v]) : Object.entries(value);
    if (entries.length === 0) out[prefix] = Array.isArray(value) ? "[]" : "{}";
    for (const [k, v] of entries) flatten(v, prefix ? `${prefix}.${k}` : String(k), out);
  } else out[prefix] = JSON.stringify(value);
  return out;
}

const area = (key) => {
  const parts = key.split(".");
  if (parts[0] === "paths") return `endpoint ${parts[1]} ${["get", "post", "put", "delete", "patch"].includes(parts[2]) ? parts[2].toUpperCase() : ""}`.trim();
  if (parts[0] === "components" && parts[1] === "schemas") return `schema ${parts[2]}`;
  return parts[0];
};

const before = flatten(load(a));
const after = flatten(load(b));
const groups = new Map();
const add = (key, line) => {
  const g = area(key);
  if (!groups.has(g)) groups.set(g, []);
  groups.get(g).push(line);
};

for (const k of Object.keys(after)) {
  if (!(k in before)) add(k, `  + ${k} = ${after[k]}`);
  else if (before[k] !== after[k]) add(k, `  ~ ${k}: ${before[k]} -> ${after[k]}`);
}
for (const k of Object.keys(before)) if (!(k in after)) add(k, `  - ${k} (was ${before[k]})`);

if (groups.size === 0) {
  console.log("No differences.");
} else {
  for (const [g, lines] of [...groups].sort()) console.log(`${g}\n${lines.join("\n")}\n`);
  console.log("Next: follow .agents/skills/api-contract-sync/SKILL.md (types -> client -> usages -> mock -> docs).");
}
