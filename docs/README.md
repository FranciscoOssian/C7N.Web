# docs/

| File | Read it when you need… |
|---|---|
| [prod-spec.md](prod-spec.md) | what the product does, for whom, business rules, journeys, scope (non-technical) |
| [system-spec.md](system-spec.md) | how it is built: stack, architecture, state, algorithms, conventions, verification |
| [ux-guidelines.md](ux-guidelines.md) | the UX bar, interaction rules, anti-patterns, the review checklist |
| [design-system.md](design-system.md) | exact tokens, components and anatomy of nodes/edges/surfaces |
| [api-contract.md](api-contract.md) | digest of the OpenAPI contract + rules for consuming it |
| [decisions.md](decisions.md) | why things are the way they are, post-mortems, open assumptions |
| `api/openapi.v1.json` | the contract snapshot (source of truth; refresh with `npm run api:pull`) |

If these docs and the code disagree, the **OpenAPI** wins for API facts and the **code** wins for current behavior — then fix the docs.
