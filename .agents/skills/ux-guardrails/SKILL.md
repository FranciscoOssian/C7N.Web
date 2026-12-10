---
name: ux-guardrails
description: Guardrails for any UI or interaction change in the C7N front-end (Apple-level UX adapted to the web). Use before and after changing components, styling, layout, hover/hit areas, dialogs, copy, motion, or adding a feature; also when asked to "improve the UX/design".
---

# UX guardrails

Read `docs/ux-guidelines.md` (principles, interaction rules, anti-patterns, change policy) and `docs/design-system.md` (tokens/anatomy) first.

## Before changing

1. Is this change **substantially** better for the user? If not, don't change existing visuals/behavior. Additive is fine.
2. Does it move/hide anything? Then compensate discoverability (a feature that becomes harder to find counts as removed).
3. Identify the pattern it belongs to (node card, glass chrome, dock, Spotlight, sheet, inset list, segmented control…) and reuse it.

## While changing

- Use tokens only (`bg-card`, `text-muted-foreground`, `var(--ring)`); no new colors/radii/shadows/fonts. Accent blue for selection/primary; red only for errors; connections neutral.
- Fills over outlines; glass only for floating chrome; generous radii; sentence-case copy; verbs on buttons.
- Interactive targets ≥ 32 px; **nothing may overlap a port's hit area**; hover-revealed UI must be contiguous with its trigger and also reachable via selection/menu/keyboard.
- Everything undoable (go through `stores/editor.ts` actions); destructive actions reversible or confirmed; unsaved state visible and guarded.
- Add strings to **both** dictionaries; check long Portuguese strings don't truncate critical text.
- Respect `prefers-reduced-motion`; use the spring easing token; no motion that shifts content under the cursor.

## After changing — checklist

- [ ] Light **and** dark look right; narrow width doesn't break.
- [ ] Keyboard path exists (focus ring visible, Esc closes, Enter confirms).
- [ ] No "AI look" tells (see anti-patterns): tiny mono labels, dashed boxes, outlined everything, decorative color.
- [ ] `npm run typecheck && npm run build && npm run verify` pass; for new interactions add a check to `tools/verify/smoke.mjs`.
- [ ] Docs updated (`ux-guidelines`, `design-system`, `prod-spec`, `decisions`) if a rule/token/behavior changed.
