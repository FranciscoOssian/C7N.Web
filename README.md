<div align="center">

# C7N Web

**Visual workflow editor, live execution monitor, and public landing for the [C7N](https://github.com/FranciscoOssian/C7N) workflow engine.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![React Flow](https://img.shields.io/badge/React%20Flow-v13-FF0072?style=flat-square)](https://reactflow.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)

</div>

---

## About

**C7N Web** is the front-end client for the **C7N** workflow orchestration engine (`C7N.Engine` & `C7N.Api`). It consumes the API's OpenAPI 3.1 contract directly — all execution semantics live in the back-end, while the browser handles graph editing, node layout, and local UX state.

* **Backend & Engine:** [`C7N`](https://github.com/FranciscoOssian/C7N)
* **Visual Editor & Landing (this repo):** `C7N.Web`

---

## Features

* **Dynamic node catalog & forms:** node types, parameter fields, dropdown options, and output handles are loaded at runtime from `GET /nodes` (supporting `ManualTriggerNode`, `HttpRequestNode`, `SetNode`, `IfNode`, and future node types without UI changes).
* **Node canvas (`@xyflow/react` v13):** drag-and-drop palette, Spotlight quick-add (`N`, `+`, double-click canvas, or drop a connection on empty space), multi-select, copy/paste/duplicate, 100-step undo/redo with input coalescing, snap-to-grid, and Dagre auto-layout. Cycles are allowed natively.
* **Three-column Node Inspector:**
  * **Input:** merged upstream outputs with click-to-copy `<< path.to.field >>` template expressions.
  * **Parameters:** dynamic inputs, visual/raw JSON editor, template highlighting, and per-node execution policy selector (`EveryToken` default, `WaitAll`, `OnDemand`).
  * **Output:** live or historical node payload, channel, and error details.
* **Live execution & history:** asynchronous runs with real-time SSE (`EventSource`) + snapshot sync and automatic polling fallback, cooperative cancellation (`POST /executions/{id}/cancel`), and an execution history drawer merging server runs with a local IndexedDB cache (with read-only canvas replay).
* **Public landing & setup guide:** interactive client-side flow simulation, three-policy lab, and self-hosted quickstart at `/{locale}` and `/{locale}/get-started`.
* **Bilingual & themed:** English (`en`, default) and Brazilian Portuguese (`pt-BR`), plus Light / Dark / System themes.

---

## Routes

| Route | Description |
| :--- | :--- |
| `/{locale}` | Public product landing page with interactive flow & policy demos |
| `/{locale}/get-started` | Self-hosted setup guide |
| `/{locale}/workflows` | Workflows list, search, JSON import, and creation |
| `/{locale}/workflows/{id}` | Visual workflow editor and execution monitor |

---

## Running Locally

### Prerequisites

* [Node.js](https://nodejs.org/) (LTS — `20.9+` for the web app; `22.12+` if running `npm run verify`)
* Running [`C7N.Api`](https://github.com/FranciscoOssian/C7N) instance **or** the built-in mock API

### 1. Run with the real `C7N.Api`

Start `C7N.Api` first (listens on `http://localhost:5195` by default), then:

```bash
git clone https://github.com/FranciscoOssian/C7N.Web.git
cd C7N.Web

cp .env.example .env.local
# Set NEXT_PUBLIC_API_URL=http://localhost:5195 in .env.local

npm install
npm run dev
```

Open `http://localhost:3000` (redirects to `/en` or `/pt-BR`). To jump straight into the editor, visit `http://localhost:3000/en/workflows` (or `/pt-BR/workflows`).

> **Note:** `NEXT_PUBLIC_API_URL` is inlined by Next.js at build time. Rebuild (`npm run build`) whenever you change it for production starts (`npm start`).

### 2. Run standalone with the built-in Mock API

No .NET SDK required — useful for UI work and smoke testing:

```bash
# Terminal 1 — starts fake C7N.Api on :5000 (defaults match NEXT_PUBLIC_API_URL fallback)
npm run mock:api

# Terminal 2
npm install
npm run dev
```

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server (`http://localhost:3000`) |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run mock:api` | Run zero-dependency fake `C7N.Api` on `MOCK_PORT` (default `5000`) |
| `npm run verify` | Build (if needed), start mock API + prod server, and run Chromium smoke tests (`tools/verify/smoke.mjs`, requires `CHROME_PATH` or `@sparticuz/chromium`) |
| `npm run api:pull` | Download live OpenAPI spec from `C7N.Api` (Development mode) to `docs/api/openapi.v1.json` |
| `npm run api:diff` | Show structural diff between previous and current OpenAPI snapshots |
| `npm run gen:api` | Generate TypeScript schema definitions (`src/lib/api/schema.d.ts`) from the OpenAPI snapshot |
| `npm run skills:sync` | Mirror `.agents/skills` into other agent tool folders |

---

## Project Structure

```text
src/
  app/[locale]/
    (marketing)/       # Isolated public landing and get-started guide
    (app)/             # Workflows list and React Flow editor
  components/
    editor/            # Canvas, dock, node/edge views, inspector, history drawer, Spotlight
    home/              # Workflows list and sidebar
    marketing/         # Landing sections, client-side flow & policy simulations
    common/ & ui/      # Shared components and Radix/Tailwind primitives
  stores/              # Zustand stores (editor, execution, ui)
  lib/
    api/               # Typed API client, React Query hooks, OpenAPI-derived types
    i18n/              # Locale routing, provider, and typed EN / PT-BR dictionaries
    execution.ts       # SSE + snapshot + polling execution sync
    layout.ts          # Dagre auto-layout and topology reconciliation
    layout-db.ts       # IndexedDB persistence (node positions & local run history)
    workflow-io.ts     # API <-> React Flow graph mapping, sanitization, import/export
docs/                  # Product, system, UX, design system, and OpenAPI contract specs
tools/                 # Mock API server and Puppeteer browser smoke test
scripts/               # OpenAPI pull/diff and agent skill sync scripts
```

---

## Documentation

Detailed specifications live in [`docs/`](docs/README.md):

* [`AGENTS.md`](AGENTS.md) — project overview, invariants, and development workflow
* [`docs/prod-spec.md`](docs/prod-spec.md) — product behavior, personas, and business rules
* [`docs/system-spec.md`](docs/system-spec.md) — architecture, stores, and execution sync
* [`docs/ux-guidelines.md`](docs/ux-guidelines.md) & [`docs/design-system.md`](docs/design-system.md) — UX bar and visual tokens
* [`docs/api-contract.md`](docs/api-contract.md) — OpenAPI 3.1 contract digest

---

## License

Source-Available under the [PolyForm Shield License 1.0.0](https://github.com/FranciscoOssian/C7N/blob/main/LICENSE.md) (with [CLA](https://github.com/FranciscoOssian/C7N/blob/main/CLA.md) for contributions). See the [`C7N`](https://github.com/FranciscoOssian/C7N) repository for full terms.