# MILESTONE_M3B — Explicit Compositional Reasoning Workflow (Interactive)

## Scope delivered
- Added canonical `composeRelationChain` workflow in core logic.
- Workflow executes explicit 3-step reasoning:
  1. premise-1 encode (`subject relation bridge`)
  2. premise-2 encode (`bridge relation object`)
  3. composed conclusion (`subject relation object`) with `derivedFrom` links.
- Added UI controls for chain composition and visible M3-B reasoning trace table.
- Added deterministic trace artifacts in `traceLog` (`compose-chain`, `composedTraceId`) and `reasoningLog`.
- Added tests validating compositional correctness and deterministic replay for same seed + identical operations.

## Binary acceptance criteria
- [ ] Compositional chain creates 2 premise traces + 1 conclusion trace with explicit provenance.
- [ ] UI exposes chain inputs and displays reasoning steps + conclusion trace id.
- [ ] Same seed + same operation sequence yields byte-equivalent final state.
- [ ] `npm test` and `npm run smoke` pass.

## Verification commands
```bash
npm test
npm run smoke
node --input-type=module -e "import {createInitialState,step} from './src/core/neuralMemory.js'; const ops=[{composeChain:{subject:'A',relation:'links',bridge:'B',object:'C'}},{cue:'A links C'},{composeChain:{subject:'N1',relation:'feeds',bridge:'N2',object:'N3'}}]; let a=createInitialState(77),b=createInitialState(77); for (const op of ops){a=step(a,op);b=step(b,op);} console.log(JSON.stringify(a)===JSON.stringify(b)?'DETERMINISTIC_REPLAY:PASS':'DETERMINISTIC_REPLAY:FAIL');"
```
