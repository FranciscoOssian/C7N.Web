#!/usr/bin/env node
/**
 * Downloads the live OpenAPI document to docs/api/openapi.v1.json (the contract snapshot).
 * The previous snapshot is kept as docs/api/openapi.v1.previous.json so `npm run api:diff` can compare.
 *
 *   npm run api:pull            # uses NEXT_PUBLIC_API_URL (.env.local) or http://localhost:5000
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

function envUrl() {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  for (const f of [".env.local", ".env"]) {
    if (!existsSync(f)) continue;
    const m = readFileSync(f, "utf8").match(/^NEXT_PUBLIC_API_URL=(.+)$/m);
    if (m) return m[1].trim();
  }
  return "http://localhost:5000";
}

const base = envUrl().replace(/\/+$/, "");
const url = `${base}/openapi/v1.json`;
const out = "docs/api/openapi.v1.json";
mkdirSync("docs/api", { recursive: true });

const res = await fetch(url).catch((e) => {
  console.error(`Could not reach ${url}: ${e.message}\nIs the API running in Development mode?`);
  process.exit(1);
});
if (!res.ok) {
  console.error(`${url} -> HTTP ${res.status}`);
  process.exit(1);
}
const spec = await res.json();
if (existsSync(out)) copyFileSync(out, "docs/api/openapi.v1.previous.json");
writeFileSync(out, JSON.stringify(spec, null, 2) + "\n");
console.log(`Saved ${out} (${Object.keys(spec.paths ?? {}).length} paths, ${Object.keys(spec.components?.schemas ?? {}).length} schemas).`);
if (existsSync("docs/api/openapi.v1.previous.json")) console.log("Compare with: npm run api:diff");
