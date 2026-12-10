---
name: api-contract-sync
description: Update the C7N front-end when the OpenAPI contract changes or when touching API code. Use when a new OpenAPI document/URL is provided, when types/endpoints/enums in src/lib/api change, or when execution/history code depends on API fields. The front-end follows the contract; it never guesses back-end behavior.
---

# API contract sync

The OpenAPI document is the **only** source of truth. Act like a front-end developer receiving an updated contract: read it, diff it, adapt. Do not
speculate about server internals and do not suggest back-end changes.

## Steps

1. **Get the new contract.** If the user pasted it, save it to `docs/api/openapi.v1.json` (move the old one to `docs/api/openapi.v1.previous.json`).
   If the API is running: `npm run api:pull`. Then `npm run api:diff` (or `node scripts/api-diff.mjs old.json new.json`).
2. **Classify each difference**: new/removed endpoint · changed request/response schema · new/removed/renamed field · enum value change · required/nullable change · SSE payload change · tag-only change (ignore).
3. **Update types** in `src/lib/api/types.ts` one-to-one with `components.schemas` (keep the schema name in comments). Respect `null` types and optional vs. required.
4. **Update the client** (`src/lib/api/client.ts`) for new/removed endpoints; keep it the only place that calls `fetch`.
5. **Fix usages** — run `npm run typecheck` and follow the errors. Also grep for string comparisons of statuses/enums (e.g. `"Ready"`) that TypeScript cannot flag.
   Pay attention to: `lib/execution.ts` (SSE/snapshot), `lib/runs.ts` (history), `lib/workflow-io.ts` (conversion/sanitization), `stores/execution.ts`, `components/editor/history-drawer.tsx`.
6. **Dynamic catalog stays dynamic.** New node types/parameters come from `GET /nodes`; only add UI metadata via the `new-node-type` skill.
7. **Update the test double**: `tools/mock-api/server.mjs` must mirror the new contract.
8. **Update docs**: `docs/api-contract.md` (digest + date), `docs/decisions.md` (anything the contract does not say = an assumption entry), and `prod-spec`/`system-spec` if behavior changed.
9. **Verify**: `npm run typecheck && npm run build && npm run verify`.
10. **Report** what changed in the contract, what you adapted, and any assumption you had to make (ask the owner instead of inventing).

## Rules

- Never rely on undocumented behavior silently. If you must, isolate it in one function/constant and list it in `docs/decisions.md` §5.
- Do not widen types with `any` to make errors disappear.
- Keep user-facing behavior stable unless the contract forces a change; if it does, say so explicitly.
