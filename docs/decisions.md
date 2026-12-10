# Decisions, history and open assumptions

> Append new entries at the bottom of each section. Keep them short: context → decision → consequence.

## 1. Directives from the product owner (apply to every change)

- **D-01** The front-end mirrors the OpenAPI protocol exactly; it never imagines what the API does and does not suggest API changes. Contract changes arrive as a new OpenAPI document; adapt like a front-end dev would.
- **D-02** UX is the top priority: Apple-level intuitiveness, adapted to the web (see ux-guidelines.md). Do not change existing visuals/behavior unless it substantially improves UX; additive improvements are welcome.
- **D-03** Do not remove or hide features without compensating discoverability (history moved into a menu was perceived as removed → restored as a toolbar button).
- **D-04** Docs and code identifiers are in English. The UI is bilingual (en default, pt-BR).
- **D-05** Verify UI work in a real browser, not only by type-checking/building.

## 2. Architecture decisions

- **D-10** Next.js App Router with locale in the URL (`/en`, `/pt-BR`), `proxy.ts` redirect, typed flat dictionaries. Chosen over `next-intl` to keep dependencies minimal and keys type-safe.
- **D-11** One custom React Flow node type (`c7n`) whose outputs/inputs come from the catalog, instead of one component per node type. New back-end nodes work without front-end changes (only optional icon/color/defaults in `node-meta.ts`).
- **D-12** Dirty state includes positions (saved together with the workflow) so Save/Undo/leave-guard are consistent. Positions never go to the API.
- **D-13** Single Save action persists PUT + IndexedDB layout. No auto-save.
- **D-14** Execution sync = SSE + snapshot in parallel, `touched` set to avoid regressing nodes, final forced snapshot, polling fallback on SSE error.
- **D-15** History = server runs (filtered by `workflowId` from the snapshot) merged with a local IndexedDB copy (20/workflow). Server wins; local is the fallback. Deleting removes both.
- **D-16** Tailwind v4 + hand-written shadcn-style primitives (the shadcn CLI could not be used in the build sandbox). TypeScript pinned to 5.9 (TS 7 breaks Next's type-check path).
- **D-17** Fonts are self-hosted (`@fontsource*`); system font stack first so Apple devices get SF Pro.
- **D-18** `@xyflow/react` v13 changeset API is used directly; theming via CSS variables because `colorMode` was removed.

## 3. UX decisions and post-mortems

- **D-20 (bug)** Dragging a port did not connect: the unconnected-output `+` button's wrapper overlapped the port's hit area and captured the click. Fix: `+` sits 20 px beyond the port, connector line is `pointer-events-none`, ports get a 32 px hit area. Guarded by `npm run verify`.
- **D-21 (bug)** The node's hover toolbar disappeared on the way to it (10 px gap). Fix: toolbar wrapper touches the card (`bottom-full` + `pb-2`) and is also shown when selected. Guarded by `npm run verify`.
- **D-22** Redesign toward Apple-like UX: glass chrome, fills over outlines, one accent, app-icon node glyphs with state badge on the icon, floating dock for canvas tools, Spotlight picker, menu consolidation in "···", inspector as a sheet with inset cards and a segmented policy control.
- **D-23** Spotlight entry points: `N`, top-right `+`, double-click on empty canvas, unconnected-output `+`, dropping a connection on empty space.
- **D-24** Input column of the inspector shows the **merged** upstream data because that is what `<< >>` resolves against (idea adopted from an alternative implementation).
- **D-25** Empty canvas offers a one-click "Add Manual Trigger" because the engine requires one.
- **D-26** Status badge lives on the node's icon corner (not inline) so titles are never truncated by state.
- **D-27** Clear execution is shown only when a run exists and nothing is running (progressive disclosure).
- **D-28** Contract sync (2026-12-06): `HttpRequestNodeParams` / `HttpRequestMethods` rename, `retries` removed from defaults/catalog/payloads, `timeout` nullable (omitted → 30s default, UI enforces `>= 1`), `GET` requests keep `body` editable with an "Ignored for GET requests" hint (rather than hiding it), `headers` notes default `User-Agent: C7N/1.0`, and `<< items[0] >>` / `<< headers.etag[0] >>` path syntax confirmed (resolving former assumption A-03).
- **D-29 (bug)** Switching locale triggered React 19's `"Encountered a script tag while rendering React component"` console error because `ThemeProvider` (`next-themes`) lived inside `[locale]/layout.tsx` and remounted on client navigation. Fix: `src/app/layout.tsx` owns `<html>`, `<body>`, and global `Providers`, while `[locale]/layout.tsx` provides `I18nProvider` (syncing `document.documentElement.lang`). Also guarded `useEditorShortcuts` against synthetic/autofill `keydown` events without `e.key`.
- **D-30** Contract sync (2026-12-09): cooperative execution cancellation (`POST /executions/{id}/cancel` returning `202`/`409`, `NodeCancelled`/`WorkflowCancelled` SSE events, `Cancelled` status on nodes and workflows, `DELETE /executions/{id}` returning `409` while active). Resolved former assumption A-05: active runs cannot be deleted and instead expose Cancel; `Cancelled` is rendered with a neutral stopped state (distinct from `Failed`), ignoring .NET cancellation `error` strings as error alerts.
- **D-31** Contract sync (2026-12-09): removed `BufferMode` enum and `Connection.bufferMode` across API types, graph model, editor store, edge inspector select, edge pill renderer, i18n dictionaries, and mock API after `BufferMode` was removed from the backend engine and OpenAPI spec. `EdgeInspector` remains for displaying the selected connection endpoints and delete action.
- **D-32** Execution policy alignment (2026-12-09): default `executionPolicy` is `"EveryToken"` (`DEFAULT_EXECUTION_POLICY = "EveryToken"` in `src/lib/graph-types.ts`), resolving former assumption A-01; the node card chip renders only for `"WaitAll"` and `"OnDemand"`, and the inspector selects `"EveryToken"` when `executionPolicy` is omitted. `OnDemand` executes as soon as all `<< ... >>` placeholders in the node's own parameters can be resolved from incoming data (without waiting for unrelated upstream parents), resolving former assumption A-02.
- **D-33** Route groups `(marketing)` and `(app)` (2026-12-09): split `src/app/[locale]/` into `(marketing)` (`/{locale}` landing page; placeholder at the time, superseded by D-34) and `(app)` (`/{locale}/workflows` list and `/{locale}/workflows/[id]` editor). Root `src/app/layout.tsx` keeps `ThemeProviders` (`next-themes`, preserving D-29). `(marketing)` owns its own presentation CSS (`marketing.css`) and website layout/components (`src/components/marketing/*`) completely decoupled from the app's `ui/*` controls, `.glass` chrome, sidebars, stores, React Flow styles, and `AppProviders`, sharing only brand identity (`Logo`) and theme color/typography tokens. `(app)/layout.tsx` owns `AppProviders` (`QueryClientProvider`, `TooltipProvider`, `Toaster`) and React Flow styles (`app.css`).
- **D-34** Landing v1 (2026-12-10): `(marketing)` now holds the definitive public landing (no longer a placeholder). Own composition and CSS (`marketing.css`, `src/components/marketing/*`); shares only brand tokens and `Logo` with the app. Copy lives in `src/lib/i18n/landing.ts` (spread into `dictionaries.ts`). Two fully client-side simulations (no API, no app stores): the live flow stage (Manual Trigger → HTTP Request → Set → If, SVG Bézier edges, luminous tokens animated with `requestAnimationFrame`, event stream, node inspector) and the "same flow, three policies" lab. Horizontal layout when the stage is ≥1000px wide, vertical (top/bottom ports) otherwise; `prefers-reduced-motion` skips token travel. Template examples use real engine paths (`<< order.total >>`), because the engine resolves by path over merged data, not by node name. Public links are constants in `src/components/marketing/constants.ts` (`GITHUB_URL`; license/CLA links assume the `main` branch).
- **D-35** Landing round 2 (2026-12-10): the public landing no longer links into the editor (a deployed landing may have no connected backend). Primary CTA is "Get Started" -> `/{locale}/get-started` (`(marketing)`), a first-steps guide to run the engine (`C7N`) and the editor (`C7N.Web`) self-hosted. The nav item "Diferenciais" anchors to the policies lab (`#lab`). The node showcase lists only the 4 nodes that exist today; "Workflow as a node" was added to the roadmap. Landing copy avoids implementation details and performance claims (no benchmarks yet).
- **D-36** Landing mobile pass (2026-12-10): the live flow stage never stacks vertically anymore. Below 1030px the 4 nodes form a 2x2 grid (Trigger, HTTP / Set, If) and the HTTP -> Set connection wraps to the second row with a rounded route (`routeBack` in `graph.tsx`); on narrow phones nodes use a compact variant (no summary, wrapped title, no play button because the header Run button exists). On < lg the events log and the node inspector share one panel with 4 tabs (Events, Input, Parameters, Output); tapping a node switches to the inspector. The policies lab uses a segmented control + only the chosen policy's description on mobile. Roadmap went back to the original layout (group markers 24px, smaller indented item bullets) with exact vertical centering; the scroll-triggered animation was dropped for now.

## 4. Review of an alternative implementation (another AI's front-end) — what was kept and rejected

Kept: local execution history idea, merged input, "Add Manual Trigger" CTA on empty canvas, delete-connection action, click-to-copy on values, one-line node descriptions in the palette.
Rejected: marking dirty on every change (including selection), clearing a number field forcing `0`/`30` while typing, key/value editor that reorders/loses rows and stringifies all values,
polling timeout that reports "Completed" without knowing, green/red branch coloring, no locale in the URL, whole-store subscriptions in nodes, hard-coded outputs per node, hard-coded default policy.

## 5. Open assumptions (not stated by the OpenAPI) — verify with the engine owner

- **A-04** Whether the server keeps executions across restarts, and in what order `GET /executions` returns ids (UI looks up at most 200 and sorts by `startedAt`).
- **A-06** `ExecutionEventPayload.kind` may or may not be present in `data`; the UI relies only on the event name.
- **A-07** `GET /openapi/v1.json` is available only in Development; production builds must not depend on it.

## 6. Known limitations

Browser back button is not guarded; touch devices see the node toolbar only on selection; keyboard-only canvas editing is not implemented; history lookup cost grows with the number of server executions.
