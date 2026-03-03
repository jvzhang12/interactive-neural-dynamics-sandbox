# Milestone M2-B Contract (M2 Completion)

## Scope In
- Add explicit drift timeline/history surface in UI (per-tick history, not only current snapshot).
- Surface consolidation/decay/interference/fork effects over time in summary + dedicated timeline panel.
- Add deterministic tests validating timeline progression and correctness.

## Scope Out
- No persistence/backend storage.
- No probabilistic/non-deterministic timeline mutations.

## Binary Acceptance Criteria
1. `step()` writes deterministic per-tick history entries with drift fields.
2. UI shows a drift timeline table with per-tick deltas and cumulative drift summary totals.
3. Tests cover timeline progression and deterministic replay equivalence.
4. Verification passes from repo root.

## Verification Commands (exact)
```bash
npm test
npm run smoke
```
