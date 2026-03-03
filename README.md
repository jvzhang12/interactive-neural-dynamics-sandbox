# Interactive Neural Dynamics Sandbox

M2-A extends the deterministic memory simulator with visible trace forking so alternate memory branches can be explored without randomness drift.

## Development

Run:

```bash
npm run dev
```

This serves the repository root at `http://localhost:4173/`.
Open the UI at:

- `http://localhost:4173/app/`

## M2-A fork interaction flow (exact)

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

## Verification commands

```bash
npm test
npm run smoke
```

Smoke command behavior:
- starts an isolated local server (prefers `:4173`, auto-falls forward up to 49 ports)
- verifies `http://localhost:<port>/app/` responds
- runs Node test suite

To explicitly validate port-conflict recovery behavior:

```bash
npm run smoke:check-conflict
```

## Neural memory module source of truth

`neuralMemory` is defined in **one canonical file**:

- `src/core/neuralMemory.js`

Both test code and browser UI import from this shared path:

- tests: `tests/core.test.js` -> `../src/core/neuralMemory.js`
- app: `app/main.js` -> `../src/core/neuralMemory.js`
