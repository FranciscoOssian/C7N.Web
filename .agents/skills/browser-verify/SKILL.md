---
name: browser-verify
description: Verify C7N front-end changes in a real browser using the mock API and the smoke test (npm run verify). Use after changing interactions, hit areas, hover behavior, z-order/overlaps, execution (SSE) flow, history, locale routing, or when a user reports "I can't click/drag X".
---

# Browser verification

Type-checking and builds do **not** catch: overlapping elements stealing clicks, hover gaps, z-order, SSE timing, IndexedDB behavior, or redirect logic. Test in a browser.

## Run

```bash
npm run typecheck && npm run build
npm run verify          # starts tools/mock-api + `next start`, runs tools/verify/smoke.mjs, stops everything
```

- Needs a browser: set `CHROME_PATH` to a Chrome/Chromium binary, or rely on the optional `@sparticuz/chromium` dependency (works in sandboxes without display).
- `NEXT_PUBLIC_API_URL` is inlined at build time; the mock listens on the port from `.env.local` (fallback `.env.example`). Rebuild after changing it.
- Tailwind v4 applies `hover:` only when the device reports hover; the smoke test launches Chromium with hover emulation (`--blink-settings=primaryHoverType=2,availableHoverTypes=2,...`). Reuse that if you write other scripts.

## Debugging an interaction bug (method that found the real causes)

1. Reproduce with puppeteer-core: open `/en/workflows/wf1`, wait for `.react-flow__node`.
2. **Hit-test**: `document.elementFromPoint(x, y)` at the center of the element that "doesn't work" — the element returned is what actually receives the click. If it isn't the target, something overlaps it.
3. For hover UI: move the mouse onto the trigger, then travel **in steps** to the revealed element and read `getComputedStyle(...).opacity`.
4. Take screenshots (`page.screenshot`) in light and dark (`page.emulateMediaFeatures([{name:"prefers-color-scheme", value:"dark"}])`) and look at them.
5. Fix, then **add a check to `tools/verify/smoke.mjs`** so it can't regress.

## Useful selectors

`.react-flow__node[data-id="…"]` · `.react-flow__handle.source[data-handleid="true"]` · `.react-flow__handle.target` · `[data-toolbar]` ·
`button[title="Execute"]` (trigger play) · `button[aria-label="Execution history"]` · `input[placeholder="Search nodes…"]` (Spotlight, English UI).
The mock workflow `wf1` has nodes `t1` (trigger), `h1` (HTTP), `i1` (If with `true`/`false`), `s1` (Set).

## Keep the mock honest

`tools/mock-api/server.mjs` mirrors `docs/api/openapi.v1.json`. Update it whenever the contract changes. It is a test double, not a spec.
