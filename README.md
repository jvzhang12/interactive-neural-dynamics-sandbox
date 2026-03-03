# Interactive Neural Dynamics Sandbox

M3-D broadens hard compositional reasoning with diversified scenario presets and explicit outcome traces while preserving deterministic replay under fixed seed + operation sequence.

## Development

```bash
npm run dev
```

Serves the repository root at `http://localhost:4173/`.
Open UI at `http://localhost:4173/app/`.

## M3-D hard compositional workflow

In **Compositional reasoning chain (M3-B)** choose a hard preset from the selector and click **Run M3-D hard scenario + Step**.

Available presets:
1. **Deep relation chain (4-hop)** — validates 3+ hop composition.
2. **Adversarial distractor / near-miss** — injects relation and object near-misses.
3. **Contradictory branch updates (latest-wins)** — applies conflicting revisions and resolves explicitly.

Visible outcomes:
- Status line reports preset + outcome.
- Reasoning trace table shows `workflow`, `conclusion trace`, and `outcome`.
- State JSON includes `scenarioId`, `chainHopCount`, and conflict policy metadata.

## Verification commands

```bash
npm test
npm run smoke
node --input-type=module -e "import {HARD_SCENARIO_PRESETS,createInitialState,step} from './src/core/neuralMemory.js'; const op={composeHardChain:{...HARD_SCENARIO_PRESETS.deep_chain_4hop,scenarioId:'deep_chain_4hop'}}; let a=createInitialState(515),b=createInitialState(515); a=step(a,op); b=step(b,op); console.log(JSON.stringify(a)===JSON.stringify(b)?'DETERMINISTIC_REPLAY:PASS':'DETERMINISTIC_REPLAY:FAIL');"
```

See `MILESTONE_M3D.md` for binary gates, per-scenario floors, and fail conditions.
