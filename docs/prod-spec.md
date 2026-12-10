# C7N Web — Product Specification

> Audience: product/UX decisions, acceptance criteria, behavior questions ("what should happen when…?").
> Non-technical on purpose. For *how it is built* see [system-spec.md](system-spec.md). For look & feel see
> [ux-guidelines.md](ux-guidelines.md) and [design-system.md](design-system.md).

## 1. What this product is

**C7N Web** is the visual editor and runner for the **C7N workflow engine** (a .NET 10 back-end). People build
automations by placing steps ("nodes") on a canvas, connecting them, running them, and reading the results.

It combines two inspirations:

- **n8n** — an approachable, productive node editor: palette, drag & drop, inspector with input / parameters / output.
- **Logic gates and Petri nets** — the engine's real semantics are token-based, so the UI must never pretend flows are
  strictly acyclic or linear (cycles are legal; a node can fire several times in one run).

The front-end is a **thin visual layer**. All execution semantics live in the back-end. The only data owned by the browser
is *visual*: node positions on the canvas, UI preferences, and a local copy of execution history.

## 2. Who uses it and what they want

| Persona | Job to be done |
|---|---|
| **Builder** (developer / technical operator) | Compose a workflow quickly, without learning IDs or JSON, and trust that what they see is what runs. |
| **Debugger** (same person, minutes later) | Run it, see which step ran / failed, inspect each step's input and output, and fix it. |
| **Maintainer** | Come back days later, find the workflow, see what happened in past runs, import/export workflows. |

Primary devices: **desktop / laptop first**, tablet second. Phones must not break, but are not optimized.

## 3. Vocabulary (use these words consistently in UI and docs)

- **Workflow** — a named graph of nodes and connections. Has a technical ID the user never has to see or type.
- **Node** — one step. Types come from the back-end catalog (today: Manual Trigger, HTTP Request, Set, If). New types
  added to the back-end must show up without front-end changes.
- **Manual Trigger** — the entry point. A workflow can only be *executed* if it has one.
- **Connection** — a link from a node's **output** to another node's **input**. Some nodes have several outputs
  (If → `true` / `false`).
- **Token** — what flows along connections during a run (Petri-net term). A node may receive many tokens and fire many times.
- **Execution policy** — how a node reacts to tokens: *EveryToken* (default), *WaitAll*, *OnDemand* (runs as soon as all `<< ... >>` placeholders in its own parameters can be resolved).
- **Template placeholder** — `<< path.to.field >>` inside parameter values, resolved by the engine against the merged
  outputs of the incoming nodes.
- **Execution / run** — one run of a workflow. Has a status and, per node, a status, output data and possibly an error.

## 4. Product principles

1. **The canvas is the hero.** Chrome recedes; frequent actions are one gesture away; rare actions live in a menu.
2. **Direct manipulation.** Drag a port to connect. Drop a connection on empty space to add the next node. Double-click a node
   to edit it. Double-click empty canvas to add a node.
3. **Progressive disclosure.** A node card shows only name + one-line summary + state. Everything else is in the inspector.
4. **Never expose plumbing.** Users don't type IDs, don't see node IDs outside a discreet line in the inspector, and don't
   write JSON unless they choose to (raw JSON is an opt-in tab).
5. **Honest state.** Always make clear what is saved vs. unsaved, what is running, what failed and why.
6. **Calm, Apple-level polish, adapted to the web.** See [ux-guidelines.md](ux-guidelines.md). Quality bar: it should feel
   intuitive without a manual.
7. **Respect the engine.** Do not copy n8n limitations that conflict with the engine (e.g. do not forbid cycles).
8. **Change policy.** Do not alter existing visuals or behavior unless the change clearly and substantially improves UX.
   Prefer additive improvements; when something is moved or hidden, discoverability must not drop (history was once hidden
   in a menu and had to come back to the toolbar).

## 5. Core journeys

### 5.1 Create a workflow
Home → **New workflow** → a workflow named "New workflow" is created immediately (ID generated silently) and the editor opens
on an empty canvas. The empty canvas offers **Add Manual Trigger** (one click) and **Browse nodes**.

### 5.2 Build
- Add nodes from the left palette (click or drag), from the **Spotlight picker** (key `N`, the `+` button, double-click on
  empty canvas, the `+` at an unconnected output, or dropping a connection on empty canvas), or by duplicating/pasting.
- Connect by dragging from an output port to an input port. Invalid obvious connections are refused (to itself, or an exact
  duplicate). **Cycles are allowed**; the user gets one calm informational toast saying so.
- Select several nodes with a drag box or Shift-click; move, copy/paste, duplicate, delete them together.
- Everything is undoable/redoable.
- A hover toolbar on each node offers Edit, Duplicate, Delete.

### 5.3 Configure a node (inspector)
Double-click a node (or the toolbar's Edit) → a large sheet with three columns:
**Input** (data arriving from previous nodes, merged — exactly what `<< >>` resolves against), **Parameters** (form generated
from the back-end catalog), **Output** (what the node produced, or the error). Clicking any value/field in Input or Output
copies its path as `<< path >>`. The node can be renamed in the header. The execution policy is picked in the Parameters column.

### 5.4 Run
- **Execute** (top bar, the trigger's play button, or Ctrl+Enter).
- If there is no Manual Trigger → a dialog explains and offers to add one. Nothing is sent to the server.
- If there are unsaved changes → they are saved first (with a toast), then the run starts.
- Nodes show live state (waiting, running, completed, failed, cancelled). Connections animate while tokens are in transit.
  A node can go running → completed several times in one run (EveryToken); the UI handles that naturally.
- While a run is active (`Pending` or `Running`), the Execute control (top bar and Manual Trigger) switches to **Cancel** (`POST /executions/{id}/cancel`, `202 Accepted`), staying in a cancelling state until `WorkflowCancelled` (or a terminal snapshot) arrives. Cancelled is distinct from Failed: completed nodes keep their output data, unstarted nodes remain Pending, in-flight nodes show Cancelled without red error alerts.
- When the run ends: a toast (success, informational cancelled, or failure with reason). **Clear execution** appears in the top bar to reset visual
  run state without touching the workflow.

### 5.5 Review history
The clock button opens **Execution history** for this workflow: runs kept by the server plus a local copy in this browser.
Each run shows status, start time, duration, node count and error (for failed runs). **View on canvas** replays that run's states on the canvas
(read-only banner "Viewing run … Exit"); the inspector then shows that run's input/output. Finished runs can be deleted (also removes
the server copy; active runs cannot be deleted until finished or cancelled). If the server is unreachable, the drawer says so and shows only the local copy.

### 5.6 Save, leave, recover
- Saving is **explicit** (button / Ctrl+S). There is **no auto-save**.
- An "Edited" indicator (dot + text) shows unsaved changes; Save is disabled when nothing changed.
- Leaving with unsaved changes (back button in the app, switching language, opening another workflow) → confirmation dialog:
  *Keep editing / Discard and leave / Save and leave*. Closing or reloading the tab triggers the browser's own warning.

### 5.7 Import / export
- **Export JSON** (editor menu) downloads the current workflow (API shape, no positions).
- **Import JSON** (home page → creates a *new* workflow with a new ID; editor menu → replaces the current graph as an undoable,
  unsaved change). Invalid JSON/shape shows a clear message and nothing is changed.

### 5.8 Preferences
Theme: Light / Dark / System (default System). Language: English (default) / Português (Brasil); first visit follows the browser.
Both are in the editor's "···" menu and in the home sidebar.

## 6. Screens (what must exist)

**Landing page (`/{locale}`)** — isolated public route (`(marketing)`) the public product landing (EN / PT-BR, light/dark/system theme): hero, an interactive client-side flow simulation, a "same flow, three policies" lab, differentiators, self-hosted vs. Cloud horizons (Cloud flagged as coming soon), public roadmap and license transparency (Source-Available, PolyForm Shield 1.0.0 + CLA). Primary CTA "Get Started" leads to `/{locale}/get-started` (first-steps guide: requirements, start the engine, start the editor, first flow) and the secondary CTA to the GitHub repository; the landing does not link straight into the editor. See D-34 and D-35.

**Workflows list (`/{locale}/workflows`)** — collapsible translucent sidebar (logo, Workflows, theme, language, collapse). Large title and count,
search (live filter by name), **Import JSON**, **New workflow**, an inset list of workflows (name + ID, chevron, delete on
hover with confirmation + toast; deleting also removes saved layout and local history). Empty / no-results / API-unreachable
states each have their own friendly message (the unreachable state names the URL and mentions CORS).

**Editor** — top bar (Back "‹ Workflows", centered editable name + Edited indicator, Undo, Redo, History, [Clear execution],
Save, Execute, "···" menu), left collapsible palette (search, grouped by category, draggable), canvas with dotted grid,
floating dock bottom-left (zoom −/%/+, fit, snap-to-grid, **Auto-arrange**), `+` button top-right, edge inspector (when exactly
one connection is selected: connection summary + delete). No minimap. Opening a workflow fits the view automatically.

**Node card** — squircle card, app-icon-style glyph with a state badge on its corner, name, one-line summary (e.g. `GET url`,
`left == right`, `3 keys`), execution-policy chip only when non-default, failure message under the summary, handle ports
(outputs labeled when more than one), a play button on Manual Trigger. Triggers have a rounded left end; If has a rounded
right end (logic-gate nod).

**Spotlight picker** — centered search field, grouped results with one-line descriptions, ↑/↓/Enter/Esc.

**Inspector** — see 5.3. **History drawer** — see 5.5. **Shortcuts guide** — discreet dialog (never permanently on screen).

## 7. Business rules (numbered for reference)

- **BR-1** A workflow needs a Manual Trigger to execute; warn *before* calling the server.
- **BR-2** IDs (workflow, node) are generated by the front-end; users never type them. Workflow ID is required by the API on create.
- **BR-3** Node types, parameters, parameter kinds, select options and output handles come from the back-end catalog at runtime.
- **BR-4** Cycles are legal. Only self-connections and exact duplicate connections are blocked.
- **BR-5** Connection lines are neutral. Red is reserved for errors/failure; green/red branch coloring (If) is **not** used.
- **BR-6** Positions are visual metadata, stored only in the browser, per workflow. Deleting a workflow deletes them.
- **BR-7** Manual positions are never destroyed automatically. New/unknown nodes are placed near their parent without moving others.
  Full re-layout happens only when no layout exists or the user clicks **Auto-arrange**.
- **BR-8** Number parameters: nullable `Number` parameters (e.g. `timeout`) omit the key when cleared so the engine applies its default (`30`); constrained parameters (`timeout >= 1`) show inline validation and clamp invalid values on blur/save.
- **BR-9** The default execution policy is *EveryToken* (selected automatically in the inspector when omitted); a policy chip on the node card shows only when a node differs from the default (*WaitAll* or *OnDemand*).
- **BR-11** No auto-save. Unsaved state is always visible and protected against loss.
- **BR-12** Execute with unsaved changes saves first.
- **BR-13** Template placeholders `<< … >>` are highlighted wherever they appear in parameters.
- **BR-14** A run's final state always comes from a final server snapshot (consistency over speed).
- **BR-15** Deleting a workflow or a history run needs an explicit action; workflow deletion needs confirmation.
- **BR-16** The UI works in English and Portuguese; every user-visible string is translated.

## 8. Feedback & copy rules

- Toasts are short, appear top-center, never block. Use them for: saved, saved-before-run, run completed/failed, copied path,
  cycle info, imported (unsaved), delete success, any error (with the server's message as description).
- Errors say what happened and what to do next; no stack traces, no jargon. API-unreachable mentions the URL and CORS.
- Sentence case everywhere. Verbs on buttons ("Execute", "Save", "Add Manual Trigger").
- Node descriptions in the picker are one friendly sentence each (translated).

## 9. Scope

**Delivered (v1):** everything above, including live execution (SSE + snapshot), Undo/Redo, copy/paste, multi-select, snap-to-grid,
auto-arrange, i18n, themes, import/export, execution history (server + local), merged input view, Spotlight picker, hover toolbar.

**Backlog (v2 candidates):** duplicate/clone a whole workflow from the list; IDE-style autocomplete for `<< >>`; server-side
history filtering (needs an API change); browser back-button interception for unsaved changes; touch-first interactions;
accessibility audit for keyboard-only canvas editing.

**Non-goals:** a minimap; auto-save; forbidding cycles; coloring branches green/red; running logic in the browser; showing IDs.

## 10. Open product questions

- Should deleting a history run really delete it on the server (current behavior) or only hide it locally?
