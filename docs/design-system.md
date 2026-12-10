# C7N Web — Design System

> Source of truth in code: `src/app/globals.css` (tokens, React Flow theming, keyframes) and `src/components/ui/*`.
> This document explains them so the look can be recreated. Rationale: [ux-guidelines.md](ux-guidelines.md).

## 1. Foundations

**Typography** — `--font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter Variable", system-ui, sans-serif`;
`--font-mono: ui-monospace, "SF Mono", "IBM Plex Mono", Menlo, monospace`. Base 14px, letter-spacing −0.003em, antialiased.

| Use | Size / weight / tracking |
|---|---|
| Page title (home) | 34 / 700 / −0.03em |
| Empty-state title | 22 / 600 / −0.02em |
| Inspector node name | 22 / 600 / −0.02em |
| Dialog title | 17 / 600 / −0.015em |
| Node title | 14 / 600 / −0.012em |
| Body / inputs | 14 / 400–500 |
| Secondary text, node summary | 12–13, `text-muted-foreground` |
| Section label in menus/palette | 11 / 600, muted (sentence case, not uppercase) |
| Code / data (JSON tree, textarea) | mono 12–12.5 |

**Radius** — `--radius: .75rem`; cards/nodes 18 px; sheets 22–26 px; inputs 10 px; icon tiles 10–14 px; buttons: pill (text) / 12 (icon) / 8 (icon-sm).

**Spacing** — 4 px base; panel padding 12–24; list rows 14–16 vertical.

## 2. Color tokens (CSS variables)

| Token | Light | Dark |
|---|---|---|
| `--background` | `#f5f5f7` | `#111113` |
| `--foreground` | `#1d1d1f` | `#f5f5f7` |
| `--card` | `#ffffff` | `#1c1c1e` |
| `--popover` | `#ffffff` | `#2c2c2e` |
| `--primary` / `--ring` / `--running` (accent) | `#0071e3` | `#0a84ff` |
| `--secondary`, `--accent` (fills) | `rgb(120 120 128 / .12)` | `/ .24` |
| `--muted` | `rgb(120 120 128 / .08)` | `/ .16` |
| `--muted-foreground` | `#6e6e73` | `#98989f` |
| `--input` (field fill) | `rgb(120 120 128 / .12)` | `/ .24` |
| `--border` (hairline) | `rgb(0 0 0 / .08)` | `rgb(255 255 255 / .10)` |
| `--destructive` | `#ff3b30` | `#ff453a` |
| `--success` | `#34c759` | `#30d158` |
| `--warning` | `#ff9f0a` | `#ff9f0a` |
| `--canvas` | `#fbfbfd` | `#0c0c0e` |
| `--canvas-dot` | `rgb(0 0 0 / .16)` | `rgb(255 255 255 / .15)` |
| `--edge` | `#b2b2b8` | `#5a5a60` |
| `--glass` | `rgb(255 255 255 / .72)` | `rgb(28 28 30 / .72)` |
| `--json-string / number / bool` | `#1f8a3b / #0a64c8 / #c2540a` | `#5dd17b / #64b5ff / #ffb067` |

**Node identity colors**: Manual Trigger `#ff9f0a` (`--node-trigger`), HTTP Request `#5e5ce6` (`--node-http`), Set `#30b0c7` (`--node-set`),
If `#bf5af2` (`--node-if`), unknown types `#8e8e93` (`--node-other`). Icon tile = `linear-gradient(180deg, color-mix(in oklab, c 80%, white), c)`,
white glyph, inset top highlight + 1px drop shadow.

**Shadows**: `--shadow-card` (hairline ring + 1px + 6/18px soft), `--shadow-card-hover`, `--shadow-float` (hairline + 10/36px) — heavier in dark mode.
**Glass** (`@utility glass`): `background: var(--glass); backdrop-filter: saturate(180%) blur(24px)`.
**Motion**: `--ease-spring: cubic-bezier(.2,.8,.2,1)`; keyframes `c7n-fade`, `c7n-pop` (opacity + `scale .96→1`), `c7n-rise` (translate 6px), `c7n-dash`
(edge dashes), `c7n-pulse` (running node halo).

## 3. Components

- **Button** (`ui/button.tsx`): variants `default` (accent fill), `secondary` (gray fill), `outline` (card + hairline), `ghost`, `destructive`, `link`;
  sizes `default` h-9, `sm` h-8, `icon` 36, `icon-sm` 32; press = scale .97; disabled = 40% opacity.
- **Input / Textarea / Select** (`ui/input.tsx`): filled (`bg-input`), radius 10, no border; focus = card fill + 2px accent ring (50%). Select uses a custom chevron (CSS in base layer).
- **Switch**: iOS style 44×26, success-green when on, white knob with shadow.
- **Badge**: pill; variants default/outline/warning/success/destructive/running (tinted background + colored text).
- **Dialog**: radius 22, `--shadow-float`, overlay `black/30` + 3px blur, pop-in; close button = small round gray chip. Large variants override radius (inspector 26).
- **Dropdown menu**: glass, radius 14, items radius 8; **highlighted item = accent fill with white text** (macOS menu behavior); radio items show a check on the left.
- **Tooltip (`Tip`)**: dark translucent chip, 12 px medium text, 400 ms delay.
- **Logo**: AND-gate "D" outline with a token dot and an output stub.

## 4. Editor surfaces

- **Top bar**: 52 px, glass, hairline bottom shadow; 3-column grid (back | centered name | actions). Back is accent-colored "‹ Workflows".
  Order of actions: Undo, Redo, History, [Clear execution — only when a run exists and nothing runs], Save (secondary; accent text when dirty; disabled when clean),
  Execute (accent pill, play icon; switches to secondary Cancel pill with stop square — or disabled Cancelling… spinner — while running), "···" (Export, Import, Shortcuts, Appearance radio, Language radio).
- **Left palette**: 272 px glass panel (collapses to a 56 px rail). Search is a small filled field. Rows: 32 px icon tile + title + one-line description.
- **Dock** (bottom-left): glass pill, 8 px from edge ×2 (`!m-4`): `−`, zoom %, `+`, | fit, snap (accent when on), | Auto-arrange (icon + label ≥ sm).
- **`+` button** (top-right): 40 px round glass button. **Edge inspector**: 256 px glass card with connection endpoints and delete.
- **Spotlight**: 620 px max, radius 20, top 14%, 56 px search field (18 px text), result rows radius 10 (**active row = accent fill, white text**),
  footer hints (↑↓ navigate · ↵ add · esc close).
- **Inspector**: large sheet (96vw × 88vh, max 1440), radius 26; header = 48 px icon tile + 22 px editable name + type label + status badge;
  body = three white cards (radius 18) on a muted well: Input | Parameters (1.2×) | Output; section headings 13/600 muted.
  Execution policy = segmented control (3 segments, selected = card with shadow) + one-line explanation below.
- **History drawer**: right side sheet 448 px (no radius on the attached edge). Each run is a bordered card with status badge, time, duration, node count, error, View on canvas.
- **Home**: 240 px glass sidebar (64 px collapsed); content max-width 768; inset list (radius 18, card background, hairline dividers, chevron, hover-revealed delete).

## 5. Node card anatomy

Width **252**, min-height 72 (grows with output count: `44 + 28·outputs`), radius 18, background `--card`, `--shadow-card` (hover → card-hover),
padding `12 14 12 12`, gap 12. Left: 40 px icon tile (radius 12) with a **18 px state badge** at its bottom-right (ring 2px card color):
spinner on accent (running), check on green (completed), warning triangle on red (failed), stop square on neutral foreground/75 (cancelled), plain chip (pending/ready).
Middle: title (14/600), summary (12 muted, 1 line), optional policy chip (11, muted pill), optional failure text (11.5 red, 2 lines — shown only for Failed).
Right: play button (32 px accent circle; switches to secondary stop button while running) on Manual Trigger only; labels for multiple outputs (10.5 muted) near the right edge.
Selection = 2 px accent ring; failed = 2 px red ring (70%); running = 2 px accent ring (60%) + pulse; completed = 1 px green ring (50%); cancelled = 1 px subtle neutral ring (`foreground/20`).
Shapes: Trigger `rounded-l-[40px] rounded-r-[18px]`; If `rounded-l-[18px] rounded-r-[34px]`; others 18.
**Ports**: 12 px circles, 2 px `--edge` border, card fill; hover/connecting → scale 1.35 + accent fill; valid target → green. Hit area 32 px.
**Hover toolbar**: above the card, right-aligned, glass pill with 3 icon buttons (Edit, Duplicate, Delete) 28 px each.
**Unconnected output `+`**: 24 px round card-colored button, 20 px to the right of the port, short connector line, scales on hover.

## 6. Connections

Bézier, 1.75 px, `--edge` (hover: muted-foreground; traversed: muted-foreground; selected: accent 2.25 px; active/in-transit: accent dashed 6/6 animated).
Connection-in-progress line: accent 2 px, round caps. Interaction width 28 px.

## 7. Canvas

Background = `--canvas` with dots (gap 22, size 1.4, `--canvas-dot`). Selection box = accent at 9% fill, 60% border. React Flow attribution kept, muted (45% opacity).

## 8. Do / Don't

Do reuse tokens and patterns above. Don't introduce new colors, radii, shadows or fonts without updating this file; don't use borders where a fill or shadow works;
don't color connections by branch; don't use uppercase micro-labels.
