# Interactive Neural Dynamics Sandbox

M3-B extends the simulator from generic trace infrastructure into explicit compositional reasoning behavior with deterministic replay checks.

## Development

```bash
npm run dev
```

Serves the repository root at `http://localhost:4173/`.
Open UI at `http://localhost:4173/app/`.

## M3-B compositional workflow

1. In **Compositional reasoning chain (M3-B)** enter:
   - Subject (e.g. `Cortex`)
   - Relation (e.g. `activates`)
   - Bridge (e.g. `Thalamus`)
   - Object (e.g. `MotorOutput`)
2. Click **Compose 2-hop chain + Step**.
3. Validate output:
   - status shows composed conclusion text and trace id,
   - state JSON includes 3 added traces (2 premises + 1 conclusion),
   - conclusion includes `derivedFrom` provenance,
   - **Compositional reasoning trace (M3-B)** displays 3-step chain.

## Verification commands

```bash
npm test
npm run smoke
node --input-type=module -e "import {createInitialState,step} from './src/core/neuralMemory.js'; const ops=[{composeChain:{subject:'A',relation:'links',bridge:'B',object:'C'}},{cue:'A links C'},{composeChain:{subject:'N1',relation:'feeds',bridge:'N2',object:'N3'}}]; let a=createInitialState(77),b=createInitialState(77); for (const op of ops){a=step(a,op);b=step(b,op);} console.log(JSON.stringify(a)===JSON.stringify(b)?'DETERMINISTIC_REPLAY:PASS':'DETERMINISTIC_REPLAY:FAIL');"
```

See `MILESTONE_M3B.md` for binary acceptance criteria.
