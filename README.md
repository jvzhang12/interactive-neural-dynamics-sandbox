# Interactive Neural Dynamics Sandbox

M2-A extends the deterministic memory simulator with trace forking so alternate memory branches can be explored without randomness drift.

## Development

Run:

```bash
npm run dev
```

This serves the repository root at `http://localhost:4173/`.
Open the UI at:

- `http://localhost:4173/app/`

## M2-A interactions added

- **Fork + Step** control now clones an existing trace into a deterministic fork branch.
- Forked traces carry a `forkOf` parent pointer in state JSON.
- Summary panel includes **Fork count**.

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
