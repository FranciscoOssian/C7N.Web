---
name: new-node-type
description: Support a new back-end node type or give a node type a custom icon, color, category, defaults or card summary in the C7N front-end. Use when GET /nodes returns a new type, when a node looks generic, or when adding a parameter with special form behavior.
---

# New or customized node type

Nodes are **dynamic**: `GET /nodes` supplies type, parameters (`String|Number|Boolean|Options|Json`, `options`) and `outputs`. A new type already appears in the palette,
the Spotlight and the inspector with a generic look. **No component changes are needed.** Customize only through `src/lib/node-meta.ts`:

1. Add an entry in `KNOWN` : `{ icon (lucide), colorVar, category: trigger|action|data|flow|other, label, hasInput, defaults? }`.
   - Pick a color token already in the design system (`--node-trigger|http|set|if|other`) or, if truly needed, add a new `--node-*` token to **both** themes in `globals.css` and document it in `docs/design-system.md`.
   - `hasInput: false` hides the input port (entry-point nodes).
   - `defaults` are friendly initial parameter values (must match the contract's types).
2. Add a card summary in `summarizeNode` (one short line, e.g. `GET url`). Use translated words via the `labels` argument if text is needed.
3. Add the picker description: dictionary keys `nodedesc.<TypeName>` in **both** languages.
4. If a parameter needs special input behavior (multiline, string-map JSON, number fallbacks): `MULTILINE_PARAMS` / `STRING_MAP_PARAMS` in `components/editor/param-fields.tsx` and `NUMBER_FALLBACKS` in `node-meta.ts` — only with evidence from the contract (e.g. `additionalProperties: {type: string}`, non-nullable `int32`).
5. Outputs: never hard-code. Labeled handles and layout come from `outputs`.
6. Update `tools/mock-api/server.mjs` (catalog) and `docs/prod-spec.md` §3 (vocabulary), then run `npm run verify`.
