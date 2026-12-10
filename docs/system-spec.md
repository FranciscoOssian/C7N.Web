# C7N Web — System Specification

> Audience: engineers and coding agents. How the app is built, the contracts between its parts, and the invariants to keep.
> Product behavior: [prod-spec.md](prod-spec.md). Visual rules: [design-system.md](design-system.md). API: [api-contract.md](api-contract.md).

## 1. Purpose and boundaries

A Next.js front-end for the C7N engine (`C7N.Api`, .NET 10). Lives in the monorepo as `C7N.Web/`, next to `C7N.Engine/`
and `C7N.Api/`. It is a **pure client of the OpenAPI contract**: it never infers back-end behavior, never owns execution
semantics, and persists only visual/UX data in the browser.

## 2. Stack (pinned by what is installed — see `package.json`)

| Concern | Choice | Notes |
|---|---|---|
| Framework | Next.js **16.x** App Router + React **19** + TypeScript **~5.9** | Do **not** upgrade to TypeScript 7 until Next's type-check works with it. `middleware.ts` was renamed: use `src/proxy.ts`. |
| Canvas | `@xyflow/react` **v13** | API differs from v12: change handlers receive a **changeset** (`changes.applyTo(nodes)`, `changes.toArray()`), there is **no `colorMode`**, no `applyNodeChanges`. Theming is done in CSS. |
| Layout | `@dagrejs/dagre` v3 | `import dagre from "@dagrejs/dagre"`; use `new dagre.graphlib.Graph()` + `dagre.layout(g)`. |
| Styling | Tailwind CSS **v4** (CSS-first, `@theme inline`, `@utility`) | Tokens live in `src/app/globals.css`. No `tailwind.config`. |
| UI primitives | shadcn-style components **hand-written** in `src/components/ui` + Radix (dialog, dropdown-menu, tooltip) + `class-variance-authority` + `tailwind-merge` | `components.json` exists so the shadcn CLI can be used later. |
| Icons | `lucide-react` | |
| Toasts | `sonner` | `theme="system"`, top-center, offset 64. |
| Editor state | `zustand` v5 | three stores: editor, execution, ui. |
| Remote state | `@tanstack/react-query` v5 | workflows list, catalog, workflow fetch. |
| Local persistence | IndexedDB via `idb` (+ `localStorage` only for sidebar collapsed flags) | |
| Theme | `next-themes` (class strategy, default `system`) | |
| Fonts | `@fontsource-variable/inter` + `@fontsource/ibm-plex-mono`; system stack first | Self-hosted: builds must not need Google Fonts. |

## 3. Repository layout

```
AGENTS.md  CLAUDE.md  GEMINI.md         agent entry points (CLAUDE/GEMINI just point to AGENTS.md)
.agents/skills/<name>/SKILL.md          project skills (single source of truth)
docs/                                   specs (this folder) + docs/api/openapi.v1.json (contract snapshot)
scripts/                                api-pull, api-diff, sync-skills
tools/mock-api/server.mjs               fake C7N.Api (test double)
tools/verify/{run,smoke}.mjs            browser smoke test (npm run verify)
src/proxy.ts                            locale redirect
src/app/layout.tsx                      root layout (<html>, <body>, ThemeProviders)
src/app/[locale]/layout.tsx             locale layout (I18nProvider, dynamicParams), not-found
src/app/[locale]/(marketing)/           isolated marketing layout + marketing.css + public landing (/{locale}) and get-started guide (/{locale}/get-started)
src/app/[locale]/(app)/                 app layout (AppProviders + app.css), workflows/page (list), workflows/[id]/page (editor)
src/app/globals.css                     design tokens, base styles, shared keyframes
src/components/ui/                      button, input(+textarea,select), badge, switch, dialog, dropdown-menu, tooltip(Tip)
src/components/common/                  logo, theme-toggle, locale-switcher, json-tree, import-dialog
src/components/marketing/               landing-page, flow-stage, policy-lab, sections, site-header, graph/sim primitives
src/components/home/                    home-page, app-sidebar
src/components/editor/                  editor-page, topbar, editor-sidebar, node-palette, quick-add-dialog (Spotlight),
                                        canvas, canvas-dock, node-view, edge-view, edge-inspector, node-inspector, param-fields,
                                        history-drawer, editor-dialogs (shortcuts / no-trigger / leave), status-badge,
                                        use-workflow-actions, use-editor-shortcuts, use-add-node
src/stores/{editor,execution,ui}.ts
src/lib/api/{client,types,hooks,create}.ts   (+ schema.d.ts when `npm run gen:api` is run)
src/lib/{execution,runs,layout,layout-db,node-meta,graph-types,workflow-io,navigation,download,id,utils,query-client,use-persistent-bool}.ts
src/lib/i18n/{config,dictionaries,provider,link}
```

## 4. Configuration

- `NEXT_PUBLIC_API_URL` (no trailing slash; default `http://localhost:5000`). **Inlined at build time** — rebuild after changing.
  `.env.example` is committed; `.env.local` is git-ignored.
- The API must allow this origin via **CORS** (also for `EventSource`). The home screen's unreachable state mentions this.
- Commands: `npm run dev | build | start | typecheck | gen:api | api:pull | api:diff | mock:api | verify | skills:sync`.

## 5. Routing and i18n

- Routes: `/{locale}` (public landing in `(marketing)`), `/{locale}/workflows` (workflows list in `(app)`), `/{locale}/workflows/{id}` (editor in `(app)`). Locales: `en` (default), `pt-BR`.
- `src/proxy.ts` redirects any path without a locale prefix to `/{locale}/…` using cookie `NEXT_LOCALE`, else `Accept-Language`
  (`pt*` → `pt-BR`), else `en`. Matcher excludes `_next`, `api`, and paths containing a dot.
- `src/app/layout.tsx` is the root layout (`<html>`, `<body>`, `ThemeProviders`), so client-side locale switches never unmount `next-themes` (avoiding React 19's client `<script>` error).
- `src/app/[locale]/layout.tsx` sets `dynamicParams = false`, validates the locale with `notFound()`, and wraps children in `I18nProvider` (which syncs `document.documentElement.lang`).
- `src/app/[locale]/(marketing)/layout.tsx` loads `marketing.css` and renders a public website layout completely isolated from the app shell, `ui/*` kit, `.glass` chrome, sidebars, stores, React Flow styles, and app providers (sharing only brand mark and base theme tokens).
- `src/app/[locale]/(app)/layout.tsx` wraps the application routes in `AppProviders` (`QueryClientProvider`, `TooltipProvider`, `Toaster`) and loads `app.css` (React Flow styles + canvas/edge keyframes).
- Dictionaries are **flat typed objects** in `src/lib/i18n/dictionaries.ts` (`en` is the source of the `DictKey` type; `pt-BR`
  is `Record<DictKey, string>` so a missing translation is a compile error). `t(key, vars)` interpolates `{name}`.
  Dynamic keys are cast (`` `status.${s}` as DictKey ``): keep key families complete (`status.*`, `policy.*`, `category.*`, `nodedesc.*`).
- Always navigate with locale-aware helpers: `Link` from `lib/i18n/link`, `useLocalePath()`, `useGuardedNavigate()`.
- `useChangeLocale()` (in `locale-switcher.tsx`) swaps the first path segment, sets the cookie, and goes through the unsaved-changes guard.

## 6. Theming

Class strategy via `next-themes` (`.dark` on `<html>`). All colors are CSS variables (see design-system.md). React Flow is themed
purely through variable overrides on `.react-flow`, `.react-flow.light`, `.react-flow.dark` (v13 has no `colorMode`).
Never hard-code colors in components; use tokens (`bg-card`, `text-muted-foreground`, `var(--ring)`…).

## 7. API integration

- `src/lib/api/client.ts` is the only place that calls `fetch`. `request<T>()` adds JSON headers, maps network failure to
  `ApiError(status 0)`, maps non-2xx to `ApiError(status, detail|title|statusText, body)`, handles 204 and empty bodies.
- Methods: `listWorkflows, getWorkflow, createWorkflow, updateWorkflow, deleteWorkflow, executeWorkflow, getExecution,
  listExecutions, cancelExecution, deleteExecution, listNodes, eventsUrl(executionId)`.
- Types in `src/lib/api/types.ts` mirror `components.schemas` of the OpenAPI document one-to-one (names kept in comments).
  When the contract changes, follow `.agents/skills/api-contract-sync/SKILL.md`.
- React Query keys (`lib/api/hooks.ts`): `["workflows"]`, `["workflow", id]`, `["nodes"]`. The catalog uses `staleTime` 5 min.
  The editor's workflow query uses `staleTime: Infinity, gcTime: 0, retry: false` so each open fetches fresh data and refetches never
  overwrite local edits.
- `POST /workflows` needs an `id`: `createWorkflowWithFreshId` generates `wf-<12 chars>` and retries up to 3 times on `409`.
- **The front never invents back-end facts.** Anything not stated in the OpenAPI is recorded in `docs/decisions.md` as an assumption.

## 8. Domain model and conversions

`WorkflowNode {type,id,name,parameters|null,executionPolicy?}` / `Connection {sourceNodeId,sourceOutputId,targetNodeId,targetInputId}` /
`Workflow {id,name,nodes,connections}` (API shapes). In the editor they become React Flow elements (`lib/graph-types.ts`):

- `C7NNode = Node<{nodeType,name,parameters,executionPolicy?}, "c7n">` — single custom node type `c7n`; `data` is the workflow node minus id/position.
- `C7NEdge = Edge<Record<string, never>, "c7n">` with `sourceHandle = sourceOutputId`, `targetHandle = targetInputId` (always `"main"`),
  id = `` `${source}:${sourceHandle}->${target}:${targetHandle}` `` (so duplicates are detectable).
- `lib/workflow-io.ts`: `graphFromWorkflow`, `graphToWorkflow` (applies `sanitizeParameters`), `graphSignature` (dirty detection),
  `canConnect`, `reaches` (cycle detection), `parseWorkflowJson` (import validation; throws i18n keys), `findPlaceholders`.
- `sanitizeParameters`: strips legacy `retries` from `HttpRequestNode` when absent from the catalog; for catalog parameters of type `Number`, empty/null/NaN/"" omits the key (backend `timeout` falls back to `30`), numeric strings are coerced, integers truncated, and minimums enforced (`timeout >= 1` per `numberConfig` in `node-meta.ts`).
- IDs: `newWorkflowId()` = `wf-` + 12 chars, `newNodeId()` = `n-` + 8 chars (`lib/id.ts`, `crypto.getRandomValues`).

## 9. Editor store (`stores/editor.ts`)

State: `workflowId, name, nodes, edges, savedSignature, dirty, past[], future[], snapToGrid, coalesceKey, coalesceAt`.

- **Dirty** = `graphSignature(current) !== savedSignature`, recomputed by `derive()` after every mutation that affects persisted data.
  The signature includes name, node id/type/name/parameters/policy, **rounded positions**, and edges. Selection,
  dimensions, and drag flags are excluded. Moving a node therefore marks the workflow dirty (positions are saved on Save).
- **History**: snapshots `{name,nodes,edges}` (immutable updates make this cheap), max **100**. `commit(key?)` pushes the current state;
  commits with the same `key` within **1000 ms** coalesce (typing in a field = one undo step). Drag start commits once.
  `onBeforeDelete` in the canvas commits before React Flow deletes.
- Actions: `init, reset, markSaved(signature), discardChanges, commit, undo, redo, setName, onNodesChange, onEdgesChange, connect, addNode,
  updateNode, setParam, setPolicy, deleteNodes, deleteEdge, duplicateNodes, copySelection, paste, selectAll,
  autoLayoutAll, replaceGraph, toggleSnap`.
- `connect` returns `"ok" | "cycle" | "invalid"`; the canvas shows the informational toast for `"cycle"`.
- `addNode({type, def?, position?, near?, connectFrom?})`: `position` is exact (drop), `near` avoids overlaps (palette click, viewport center),
  `connectFrom` places the node to the right of the parent and auto-connects (only if the new type has an input). Names are made unique
  (`HTTP Request`, `HTTP Request 2`, …). Default parameters come from `buildDefaultParameters` (known defaults, else zero values from the catalog).
- Clipboard is a module-level variable (survives route changes), paste offset grows by 40px per paste; clones get new ids and unique names;
  edges between copied nodes are cloned.
- The store is reset on editor unmount (`EditorPage` cleanup), together with the execution and ui stores.

## 10. Execution sync (`lib/execution.ts`, `stores/execution.ts`)

`startExecution(workflowId, {onFinish})`:

1. `stopExecutionStream()` (invalidates previous run via a `runToken`), `begin(workflowId)` (status `Pending`, `starting`).
2. `POST /workflows/{id}/execute` → `{executionId}` (202).
3. Record a local run (`saveRun`, status Running) and prune local history.
4. Open `EventSource(eventsUrl)`; `addEventListener` for each of `WorkflowRunning, NodeRunning, NodeCompleted, NodeFailed, NodeCancelled,
   WorkflowCompleted, WorkflowFailed, WorkflowCancelled`. Node events call `setNode` and mark the node id as *touched*. A node may transition Running→Completed
   many times (EveryToken); the store simply overwrites.
5. **In parallel** fetch `GET /executions/{id}`; apply it with `skip: touched` (never regress a node SSE already updated). If the snapshot is
   already terminal, finish.
6. On `WorkflowCompleted|Failed|Cancelled` (or a terminal snapshot): `eventSource.close()` (prevents browser auto-reconnect), fetch a **final snapshot**,
   apply it with `force: true`, use its `startedAt/completedAt/error`, await saving the local run, set final status, call `onFinish`.
7. On `EventSource.onerror` before finishing: close it and **poll** `GET /executions/{id}` every 1 s (max 5 min) until terminal.
8. `cancelExecution()`: sets `cancelling: true` (prevents double-submit) and calls `POST /executions/{id}/cancel` (`202 Accepted`), keeping `cancelling` active until `WorkflowCancelled` or a terminal snapshot arrives; on `409 Conflict` (execution already finished), fetches `GET /executions/{id}` to sync to the terminal state.

Store: `{workflowId, executionId, status: WorkflowExecutionStatus|null, nodes: Record<nodeId, NodeExecutionSnapshot>, error, starting, cancelling, viewingRunId}`.
`selectIsRunning` = starting or status Pending/Running. `viewRun(run)` loads a historical run read-only. `clear()` resets everything
(and `clearExecution()` also closes the stream). Workflow-level status is `WorkflowExecutionStatus` (no `Ready`); node status is
`NodeExecutionStatus` (has `Ready`).

## 11. Execution history (`lib/runs.ts`, `lib/layout-db.ts`)

`loadRuns(workflowId)` = local runs (IndexedDB store `runs`, index `by_workflow`, capped at **20** per workflow) merged by id with
server runs: `GET /executions` (IDs only) → `GET /executions/{id}` for up to **200** IDs in parallel (`Promise.allSettled`) → keep those with
`workflowId` equal to the current one. Server data wins; local `startedAt` is only a fallback. If listing fails → `serverOk=false` and only
local data is shown. `removeRun(id)` calls `DELETE /executions/{id}` first (404/offline tolerated; `409 Conflict` aborts without touching IndexedDB) and then deletes the local copy. Active runs have their delete button disabled in `HistoryDrawer`. Runs stuck as Running/Pending that are not
active on the server or the current execution are displayed as "Interrupted". Deleting a workflow also deletes its local runs.

## 12. Layout and persistence

IndexedDB database **`c7n-web` v2**: store `layouts` (`keyPath workflowId`: `{positions, topoHash, updatedAt}`) and `runs`
(`keyPath id`, index `by_workflow`). All access is wrapped in try/catch and degrades to "no data" (private mode etc.).

- Constants (`lib/layout.ts`): `NODE_W 252`, `NODE_H 80`, `GRID 16`, horizontal gap 90, dagre `rankdir "LR"`, `nodesep 48`, `ranksep 90`.
  Dagre returns centers → convert to top-left. Self-loops are skipped when feeding dagre; cycles are fine.
- `hashTopology(nodeIds, edges)` = cyrb53 of sorted node ids + sorted `source:handle>target:handle` (order- and position-independent).
- `reconcilePositions(nodeIds, edges, stored?)`: keep stored positions for existing nodes; if none are positioned → full `autoLayout`;
  otherwise place each unpositioned node right of a positioned parent (`positionAfter` + `findFreeSpot` collision avoidance), else below the
  existing bounding box. Repeats until all are placed.
- Editor open flow: fetch workflow + catalog → read layout → reconcile → `init()` → persist the layout if it was absent or the hash changed.
- **Save** (`useWorkflowActions.save`): build payload with `graphToWorkflow(..., catalog)`; `PUT /workflows/{id}`; save positions + hash to IndexedDB;
  `markSaved(signature computed before the request)`; update the React Query cache; invalidate the list. Errors → toast, state stays dirty.

## 13. Canvas (React Flow) configuration

`nodeTypes={c7n}`, `edgeTypes={c7n}`, `selectionOnDrag`, `panOnDrag={[1,2]}` (middle/right button), `panActivationKeyCode="Space"`,
`multiSelectionKeyCode={Shift|Meta|Control}`, `SelectionMode.Partial`, `snapToGrid` from store (grid 16), `fitView` on mount
(`padding .25, maxZoom 1`), `minZoom .1`, `maxZoom 2`, `zoomOnDoubleClick={false}`, delete keys Delete/Backspace (disabled while any dialog is open),
`onConnectEnd` (drop on empty pane → Spotlight with source + position), `isValidConnection = canConnect`, `onNodeDoubleClick → inspector`.
Wrapper handles: HTML5 drop of `application/c7n-node` (palette drag), double-click on `.react-flow__pane` (Spotlight at that point).
Children: `Background` (dots, gap 22), `CanvasDock`, top-right `Panel` (`+` button, `EdgeInspector`), viewing-run banner, empty state.

**Nodes** (`node-view.tsx`): outputs are read from the catalog (`GET /nodes`) — never hard-coded; fallback `["main"]`. Output handles are spread vertically
(`(i+1)/(n+1)`), labeled when `n>1`. Input handle hidden for types with `hasInput=false` (Manual Trigger). The unconnected-output `+` button is placed
**after** the handle's hit area (`ml-5`, `pointer-events-none` line) — it must never overlap a handle. The hover toolbar's wrapper touches the card
(`bottom-full` + `pb-2`) so there is no hover gap. Status badge is on the icon corner.

**Edges** (`edge-view.tsx`): `getBezierPath`, class `c7n-edge` (+ `-traversed`, `-active` while target Running or source Completed & target Ready),
`interactionWidth 28`. Styling is CSS-only (see design-system.md).

## 14. Parameter forms (`param-fields.tsx`)

Rendered from catalog `ParameterDefinition { name, type: String|Number|Boolean|Options|Json, options? }`:

- **String** → input; name `body` (HTTP) → textarea with JSON validity hint and Format button (placeholders count as valid values;
  Format disabled if placeholders exist; shows an "Ignored for GET requests." note when `HttpRequestNode` method is `GET`). **Number** → local text state; commits valid numbers immediately; validates against `numberConfig(name)` (`min: 1` for `timeout`), clamps on blur, and omits when cleared.
  **Boolean** → iOS switch. **Options** → select from `options`. **Json** → visual key/value editor with a JSON (raw) tab (`HttpRequestNode` `headers` shows the automatic `User-Agent: C7N/1.0` hint).
- Json key/value rules: rows are local state (duplicates/empty keys allowed while editing; emitted object skips empty keys); parameters named
  `headers` and `queryParameters` are **string maps** (values stay strings); other Json params parse `123/true/false/null/{…}/[…]/"…"` to JSON types,
  everything else (including `<< >>`) stays a string. Raw tab emits only valid JSON objects and shows an error otherwise.
- Any field containing `<< … >>` gets an accent fill/ring and a "Uses: `<< path >>`" line.
- `JsonTree` (`common/json-tree.tsx`) renders node data; clicking a leaf/ icon copies `<< path >>`. `buildPath` writes array indexes as `items[0]`
  and hyphenated keys as `headers.Set-Cookie[0]`, matching the engine's template resolver.

## 15. Keyboard shortcuts and guards

Handled in `use-editor-shortcuts.ts` (ignored while typing in inputs and while any dialog is open, except Ctrl+S):
Ctrl/⌘ + S save · Enter execute · Z undo · Shift+Z / Y redo · C copy · V paste · D duplicate · A select all; `N` open Spotlight; `?` shortcuts guide.
React Flow handles Delete/Backspace, Shift/Ctrl/⌘-click, Space+drag.
Guards: `beforeunload` while dirty; `useGuardedNavigate()` opens the Leave dialog (`ui.pendingNav`) instead of navigating when dirty
(browser back button is **not** intercepted — known limit). Execute without a Manual Trigger → `ui.noTriggerOpen`.

## 16. Accessibility

Radix handles dialog/menu focus. Icon-only buttons have `aria-label`; custom controls use `role` (`switch`, `radiogroup`/`radio`, `tablist`).
Focus rings use `--ring`. Motion respects `prefers-reduced-motion` (global override in `globals.css`). Canvas editing is pointer-first;
keyboard-only canvas editing is a backlog item.

## 17. Verification

- `npm run typecheck` and `npm run build` must pass.
- `npm run verify` builds if needed, starts the mock API + production server, and runs `tools/verify/smoke.mjs` in a real Chromium
  (handle drag creates a connection, hit-testing at handle centers, toolbar hover bridge, spotlight on drop, execution badges, history incl.
  server-only restore, locale redirect, no page errors). Needs `CHROME_PATH` or the optional `@sparticuz/chromium`.
- The mock API mirrors the contract; update it whenever the contract changes. UI changes that touch hit areas/hover/z-order **must** be
  verified in a browser (see `.agents/skills/browser-verify`). Tailwind v4 applies `hover:` only on devices reporting hover — the smoke test
  launches Chromium with hover emulation.

## 18. Conventions

- TypeScript strict. No `any` unless unavoidable. Path alias `@/*` → `src/*`.
- One responsibility per file; components in `src/components/<area>`, logic in `src/lib`, state in `src/stores`.
- Components use selectors (`useStore(s => s.x)`); never subscribe to a whole store. Selectors returning new arrays/objects must return primitives
  (e.g. join ids) or use `useShallow`.
- Never mutate React Flow arrays; update immutably and go through store actions so history/dirty stay correct.
- All user-visible strings through `t()`; add keys to **both** dictionaries.
- No `localStorage`/`IndexedDB` access during SSR; use effects or helpers that guard.
- Keep the node list dynamic. UI metadata per type (icon, color, category, defaults, summary) lives only in `lib/node-meta.ts`, with a generic fallback.

## 19. Known assumptions and limits

See `docs/decisions.md` (section "Open assumptions"). Highlights: default execution policy `EveryToken` (`DEFAULT_EXECUTION_POLICY`),
history lookup limited to 200 server executions, no back-button interception, touch devices only
see the node toolbar when the node is selected.
