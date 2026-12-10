---
name: spec-maintenance
description: Keep the C7N specs and docs in sync with the code. Use after any change that alters behavior, business rules, design tokens, architecture, conventions, API assumptions, or when a decision/post-mortem should be recorded.
---

# Spec maintenance

The docs exist so the project could be regenerated from text and so any agent can work with full context. Stale docs are bugs.

## After a change, update

| If you changed… | Update |
|---|---|
| user-visible behavior, rules, journeys, scope | `docs/prod-spec.md` (keep BR-x numbering stable; add new rules at the end) |
| architecture, state, algorithms, constants, commands, conventions | `docs/system-spec.md` |
| interaction patterns, anti-patterns, review checklist | `docs/ux-guidelines.md` |
| tokens, components, anatomy | `docs/design-system.md` (and `src/app/globals.css`) |
| API usage or contract digest | `docs/api-contract.md`, `docs/api/openapi.v1.json` |
| a decision, a bug post-mortem, an assumption | append to `docs/decisions.md` (D-xx / A-xx, context → decision → consequence) |
| a new capability agents should know | `AGENTS.md` (table + rules) and, if procedural, a skill in `.agents/skills/` |

## Rules

- English, concise, concrete (include real values/names/paths; no vague prose).
- Resolve an open assumption when the contract or the owner settles it: move it from "Open assumptions" to a decision.
- Never document guesses as facts. Mark inferred behavior as an assumption with the exact place in code to change.
- If docs and code disagree: OpenAPI wins for API facts, code wins for current behavior — then fix the docs in the same change.
- After editing skills run `npm run skills:sync` to mirror them for other agent tools.
