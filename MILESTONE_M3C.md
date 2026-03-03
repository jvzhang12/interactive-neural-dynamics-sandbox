# MILESTONE_M3C — Hard Compositional Reasoning (Interactive)

## Scope delivered
- Added M3-C hard compositional workflow support in canonical core step pipeline via `composeHardChain`.
- Hard scenario now supports:
  - distractor entities/relations,
  - partial/noisy cues,
  - conflicting fact branches,
  - wrong-bridge failure behavior.
- Added deterministic conflict-resolution bookkeeping in reasoning log (`conflictResolution`, `outcome`, hard trace ids).
- Added UI hard-mode preset button: **Run M3-C hard mode preset + Step**.
- Added negative/failure tests:
  - wrong bridge blocks conclusion,
  - noisy + conflict scenario can force conflict-preferred outcome,
  - hard-mode deterministic replay consistency.

## Binary gates (must all pass)
- [ ] `npm test` passes including new hard-mode negatives.
- [ ] `npm run smoke` passes.
- [ ] Deterministic replay proof for fixed seed + hard ops prints `DETERMINISTIC_REPLAY:PASS`.
- [ ] Hard-mode reasoning entry appears with workflow `relation_chain_hard_mode_m3c`.

## Explicit fail conditions
- Any hard-mode run produces nondeterministic state for same seed + same operation sequence.
- Wrong-bridge case still emits a composed hard conclusion.
- Hard-mode UI preset missing or non-functional.
- Core smoke/test command fails.

## Verification commands
```bash
npm test
npm run smoke
node --input-type=module -e "import {createInitialState,step} from './src/core/neuralMemory.js'; const op={composeHardChain:{subject:'Cortex',relation:'activates',bridge:'Thalamus',object:'MotorOutput',distractors:[{subject:'Amygdala',relation:'activates',object:'MotorOutput'}],noisyCues:[{subject:'Cortex',relation:'weakly-activates',object:'MotorOutput'}],conflicts:[{subject:'Cortex',relation:'activates',object:'AutonomicOutput',strength:0.61}]}}; let a=createInitialState(303),b=createInitialState(303); a=step(a,op); b=step(b,op); console.log(JSON.stringify(a)===JSON.stringify(b)?'DETERMINISTIC_REPLAY:PASS':'DETERMINISTIC_REPLAY:FAIL');"
```
