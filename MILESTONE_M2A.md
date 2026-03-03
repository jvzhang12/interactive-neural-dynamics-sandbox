# Milestone M2-A Contract

## Scope In
- Add deterministic trace fork operation in core memory module.
- Expose explicit fork control flow in interactive UI (source id + optional text + optional retention).
- Extend tests to cover fork behavior + determinism + summary lineage fields.
- Update README with exact fork interaction steps and verification commands.

## Scope Out
- No non-deterministic branching heuristics.
- No drift timeline visualization yet.
- No backend persistence.

## Binary Acceptance Criteria
1. `step()` accepts fork input and produces a forked trace with parent linkage (`forkOf`).
2. Forking remains deterministic for equivalent state + input.
3. UI includes a clear fork interaction path and summary shows branch/fork visibility (`Fork count`, `Forked sources`, `Latest fork`).
4. Test suite passes via `npm test` and smoke passes via `npm run smoke`.

## Verification Commands (exact)
```bash
npm test
npm run smoke
```
