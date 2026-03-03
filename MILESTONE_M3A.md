# MILESTONE_M3A — Multi-step Reasoning Kickoff (Interactive)

## Scope delivered
- Added deterministic per-step `traceLog` in core state.
- Each step records operation sequence (`decay`, optional `encode`/`fork`, `dynamics`, optional `recall`) plus continuity fields.
- Added UI panel **Reasoning trace log (M3-A)** to inspect recent step operations.
- Added tests for trace-log determinism and invariants.

## Binary acceptance criteria
- [ ] `traceLog.length === tick` after any run.
- [ ] Equal seed + equal step inputs => identical `traceLog` payloads.
- [ ] Every trace-log entry includes `step`, `traceCount`, ordered `operations`, and seed continuity fields.
- [ ] UI displays readable trace-log rows under **Reasoning trace log (M3-A)**.

## Verification commands
```bash
npm test
npm run smoke
```
