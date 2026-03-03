# Interactive Neural Dynamics Sandbox

M3-A extends the deterministic memory simulator with a minimal multi-step reasoning operation trace log plus UI visibility, on top of M2-B drift/fork behavior.

## Development

Run:

```bash
npm run dev
```

This serves the repository root at `http://localhost:4173/`.
Open the UI at:

- `http://localhost:4173/app/`

## M2-B interaction flow (exact)

1. Enter memory text and click **Encode + Step**.
2. In **Fork interaction (M2-A)**:
   - set **Source trace id** (e.g. `T1-1`),
   - optionally set **Fork text override**,
   - optionally set **Retention** (`0.05` to `1.00`).
3. Click **Fork + Step**.
4. Validate in UI:
   - status line shows `Forked <source> → <new id>`
   - JSON state adds a new trace with `forkOf: <source id>`
   - summary updates **Fork count**, **Forked sources**, and **Latest fork**.
5. Validate drift timeline panel:
   - per-tick rows include **Decay**, **Consol.**, **Interf.**, **Drift Δ**, and **+Forks**
   - summary includes cumulative drift totals and timeline point count.

## Verification commands

```bash
npm test
npm run smoke
```


See `MILESTONE_M3A.md` for acceptance criteria.
