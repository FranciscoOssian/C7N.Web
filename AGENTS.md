# AGENTS.md — C7N Web

Visual editor and runner for the **C7N workflow engine** (.NET 10, repo siblings `C7N.Engine/` and `C7N.Api/`). This folder is the front-end:
Next.js 16 (App Router) · React 19 · TypeScript · React Flow v13 · Tailwind v4 · Zustand · TanStack Query · IndexedDB.
The goal is an **Apple-level, absurdly intuitive** node editor (n8n-like workflow building + logic-gate / Petri-net semantics).
It is a pure client of the OpenAPI contract: all execution semantics live in the back-end; the browser owns only visual data.

## Read this first (in this order, as needed)

| Doc | Use it for |
|---|---|
| `docs/prod-spec.md` | **What** to build and **why**: personas, vocabulary, journeys, screens, numbered business rules (BR-x), scope. Consult before changing behavior or answering "what should happen when…?". |
| `docs/system-spec.md` | **How** it is built: stack gotchas, folder map, domain model, store semantics, execution sync algorithm, layout/IndexedDB, canvas config, conventions, verification. Consult before touching code. |
| `docs/ux-guidelines.md` | The UX bar, interaction rules learned from bugs, anti-patterns ("AI look"), and the **change policy + checklist**. Consult before any UI change. |
| `docs/design-system.md` | Exact tokens (colors, type, radii, shadows), component specs, node/edge anatomy. Consult when writing or restyling UI. |
| `docs/api-contract.md` + `docs/api/openapi.v1.json` | The API protocol (source of truth = the OpenAPI snapshot). Consult before touching `src/lib/api/**`, execution, history. |
| `docs/decisions.md` | Why things are this way, post-mortems, directives from the product owner, **open assumptions**. Append when you decide something. |

Rebuilding from scratch? Read all of `docs/` in the order: prod-spec → ux-guidelines → design-system → api-contract → system-spec → decisions.

## Non-negotiable rules

1. **The OpenAPI is the only truth about the back-end.** Never infer or invent API behavior; never propose API changes. If something isn't in the contract, treat it as an assumption, isolate it in one place, and record it in `docs/decisions.md`. When a new OpenAPI arrives: `npm run api:pull && npm run api:diff`, then follow `.agents/skills/api-contract-sync`.
2. **Do not change existing visuals or behavior** unless the change substantially improves UX (see `docs/ux-guidelines.md` §7). Additive improvements are welcome; never reduce discoverability of an existing feature.
3. **Verify UI changes in a real browser**: `npm run typecheck && npm run build && npm run verify`. Type-checking does not catch overlapping hit areas, hover gaps, or z-order bugs.
4. **Node types, parameters and output handles are dynamic** (`GET /nodes`). Never hard-code them in components; per-type icon/color/defaults live only in `src/lib/node-meta.ts`.
5. **Every user-visible string goes through `t()`** with keys in **both** dictionaries (`src/lib/i18n/dictionaries.ts`).
6. **Use design tokens** (CSS variables / Tailwind token classes); no ad-hoc colors, radii, shadows or fonts. Red = errors only. Connections stay neutral.
7. **State discipline**: mutate the graph only through `stores/editor.ts` actions (they handle undo history and dirty state). Use selectors, not whole-store subscriptions.
8. **Keep docs in sync** with behavior changes (see `.agents/skills/spec-maintenance`). Docs and identifiers are in English.

## Commands

```bash
npm install
cp .env.example .env.local     # NEXT_PUBLIC_API_URL (inlined at build time; API must allow CORS)
npm run dev                    # http://localhost:3000 → redirects to /en or /pt-BR
npm run typecheck | build | start
npm run mock:api               # fake C7N.Api on :5000 (tools/mock-api) — mirrors the current contract
npm run verify                 # build if needed + mock API + prod server + browser smoke test (needs CHROME_PATH or @sparticuz/chromium)
npm run api:pull               # download the live OpenAPI to docs/api/openapi.v1.json (keeps the previous as .previous.json)
npm run api:diff               # structural diff of previous vs current contract
npm run gen:api                # openapi-typescript → src/lib/api/schema.d.ts (reference only)
npm run skills:sync            # copy .agents/skills to other agent tools' folders (edit scripts/sync-skills.mjs targets)
```

## Skills (`.agents/skills/<name>/SKILL.md`)

| Skill | When |
|---|---|
| `api-contract-sync` | A new/changed OpenAPI arrives, or you touch anything that talks to the API. |
| `ux-guardrails` | Before and after any UI/interaction change. |
| `browser-verify` | After any change to interactions, layout, hover, z-order, execution flow, or history. |
| `new-node-type` | The back-end added a node type, or a node needs an icon/color/default/summary. |
| `spec-maintenance` | After any change that alters behavior, tokens, rules, or assumptions. |

`CLAUDE.md` and `GEMINI.md` only point here so every agent tool reads the same instructions.
Different tools look for skills in different folders; `.agents/skills` is the canonical copy — run `npm run skills:sync` to mirror it.

## Where things live (short)

`src/app/[locale]/…` routes · `src/components/{ui,common,home,editor}` · `src/stores/{editor,execution,ui}.ts` · `src/lib/api/*` (client/types/hooks) ·
`src/lib/{execution,runs,layout,layout-db,node-meta,workflow-io}.ts` · `src/lib/i18n/*` · `tools/{mock-api,verify}` · `scripts/*`. Full map: `docs/system-spec.md` §3.
