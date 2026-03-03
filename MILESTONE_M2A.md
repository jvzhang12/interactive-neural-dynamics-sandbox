# Milestone M2-A Contract

## Scope In
- Add deterministic trace fork operation in core memory module.
- Expose fork control in interactive UI.
- Extend tests to cover fork behavior + determinism.
- Update README with delivered scope and verification commands.

## Scope Out
- No non-deterministic branching heuristics.
- No drift timeline visualization yet.
- No backend persistence.

## Binary Acceptance Criteria
1. `step()` accepts fork input and produces a forked trace with parent linkage (`forkOf`).
2. Forking remains deterministic for equivalent state + input.
3. UI includes a fork control path and displays fork count in summary.
4. Test suite passes via `npm test` and smoke passes via `npm run smoke`.

## Verification Commands (exact)
```bash
npm test
npm run smoke
```
