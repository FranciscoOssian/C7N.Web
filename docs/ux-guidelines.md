# C7N Web — UX Guidelines

> The bar: **"an absurdly intuitive interface, Apple-level, adapted to the web."** Use this document to judge any UI change.
> Concrete tokens and component specs: [design-system.md](design-system.md). Product rules: [prod-spec.md](prod-spec.md).

## 1. Principles (and what they mean here)

1. **Clarity** — one obvious primary action per area (Execute). Labels are verbs. State is always visible (Edited dot, node badges, banner when viewing a past run).
2. **Deference** — the canvas is the content; chrome is translucent and quiet. No permanent panels full of controls, no minimap.
3. **Depth** — layering communicates hierarchy: canvas < cards < floating glass (dock, toolbars, menus) < sheets/dialogs. Use soft shadows and blur, not borders.
4. **Direct manipulation** — if the user can point at it, they can drag/click it. Ports connect by dragging; dropping on empty space continues the flow; double-click edits.
5. **Progressive disclosure** — show the minimum on the surface, reveal on hover/selection/inspector. Advanced = a tab or a menu, never in the way.
6. **Forgiveness** — everything is undoable; destructive actions are reversible or confirmed; leaving with unsaved work is guarded.
7. **Consistency** — the same gesture means the same thing everywhere. The same words are used for the same concepts.
8. **Quiet confidence** — no exclamation marks, no emojis, no gratuitous animation, no marketing tone.

## 2. Interaction rules (learned the hard way)

- **Hit areas**: any draggable/clickable control must have a generous target. Ports are drawn at 12px but have a 32px hit area (`::after inset -10px`).
  Nothing may overlap a port's hit area (the `+` add-next button once covered it and broke connecting).
- **Hover surfaces must be contiguous**: a floating toolbar tied to a hover target must touch/overlap that target's hover area; a gap makes it vanish
  when the mouse travels to it. Also show it when the target is selected (touch devices have no hover).
- **Hover is an enhancement, never the only path**: every hover-revealed action is also reachable via selection, menu or shortcut.
- **Keyboard**: Spotlight supports ↑/↓/Enter/Esc; dialogs trap focus (Radix); shortcuts are listed in a discreet dialog opened with `?` or the menu.
- **Dragging**: selection box on empty-canvas drag, pan with Space+drag or middle/right button, multi-select with Shift/Ctrl/⌘.
- **Feedback latency**: UI reacts instantly (optimistic local state); long operations show a spinner on the button that triggered them.
- **Dialogs vs. sheets**: confirmations are small centered dialogs; rich editing (node inspector) is a large sheet; history is a side sheet; quick add is Spotlight.
- **No modal on modal.** Close or replace.
- **Defaults**: smart defaults everywhere (HTTP: GET, timeout 30; names are unique; placement avoids overlaps).
- **Never show a raw ID** in primary UI. IDs may appear as a discreet, muted line in the inspector/history.

## 3. Visual rules

- **One accent** (system blue) for selection, focus, primary buttons and links. **Red only for errors/destructive.** Green only for success state.
  Connections are neutral gray; they are never colored by branch.
- **Fills, not outlines**: inputs are filled gray (`--input`), cards are white/elevated with a hairline + soft shadow; avoid heavy borders.
- **Radii**: generous and consistent (cards 18, sheets 22–26, controls 10–12, pills fully round).
- **Glass** for floating/overlay chrome (top bar, sidebar, dock, menus, node toolbar) — never for content cards.
- **Typography**: system font stack (SF Pro on Apple devices), Inter elsewhere; mono only for code/data/IDs. Sentence case. Tight tracking on titles.
- **Icons**: Lucide, 16px in controls, stroke ≥ 2 for glyphs on color, consistent metaphors (Play = run, Clock = history, Sliders = edit node).
- **Node identity**: each type has an app-icon-style glyph (white on a colored gradient squircle). Shapes nod to logic gates (rounded left on triggers, rounded right on If).
- **Dark mode is a first-class citizen**: elevated surfaces are lighter than the background, shadows are heavier, accents are brighter.

## 4. Motion

- Spring-like easing (`--ease-spring`, `cubic-bezier(.2,.8,.2,1)`), 150–320 ms. Pop-in for dialogs/menus (scale .96→1 + fade), rise for floating panels.
- Meaningful motion only: running nodes pulse softly, in-transit connections animate dashes, badges pop in. Everything respects `prefers-reduced-motion`.
- Never animate layout in ways that move things under the cursor.

## 5. Content and tone

- Short, concrete, human. "Saved before running", "This connection creates a cycle. It is allowed… just make sure it can terminate."
- Error = what happened + what to try. Name the system when relevant ("Cannot reach the API at {url}").
- Empty states are a statement and a single obvious next action (no dashed boxes, no illustrations).
- Both languages are first-class; avoid idioms that don't translate; keep key families complete in both dictionaries.

## 6. Anti-patterns — what makes an interface look "AI-generated" (avoid)

- Rows of tiny mono-font labels and badges everywhere; tinted-icon-in-a-rounded-square used for *everything*; gradients on text; glowing borders.
- Dashed placeholder boxes; excessive cards-in-cards; every control outlined; identical spacing everywhere; decorative emoji.
- Toolbars crammed with icon buttons without hierarchy; uppercase section labels; generic "Welcome back!" copy.
- Hover-only controls with a gap; tiny hit targets; controls that overlap interactive elements.
- Color used for decoration rather than meaning; red used for anything but errors.

## 7. Change policy and review checklist

Do **not** change existing visuals or behavior unless the change **substantially** improves UX. When you do change something:

1. State what changes and why in the PR/summary; note anything that gets **less** discoverable (move/hide) and compensate.
2. Verify in a real browser (`npm run verify`; add a check for any interaction that failed before).
3. Check light + dark, desktop + narrow width, keyboard path, and reduced motion.
4. Update this file / `design-system.md` / `prod-spec.md` if a rule or token changed, and add an entry to `decisions.md`.

Quick checklist for any new UI: primary action obvious? state visible? undo possible? hit areas ≥ 32px? hover not required? both languages? dark mode?
no new ad-hoc colors or radii? matches the node/edge/dock/sheet patterns already in the app?
