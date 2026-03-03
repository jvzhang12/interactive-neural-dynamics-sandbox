# MILESTONE M3-D — Hard-task diversification + binary gate behavior

## Binary acceptance criteria
- [x] UI exposes **three selectable hard presets**:
  - deep relation chain (4-hop)
  - adversarial distractor/near-miss
  - contradictory branch updates
- [x] Each preset writes visible reasoning trace outcomes (`outcome`, `scenarioId`, `conclusionTraceId`).
- [x] Deterministic replay holds for fixed seed + same operation sequence.
- [x] Tests cover correctness + determinism for each preset.

## Per-task floors (interactive correctness expectations)
- `deep_chain_4hop`: must compose with `chainHopCount >= 4` and `outcome=composed`
- `adversarial_near_miss`: must keep target composition while recording distractors
- `contradictory_branch_updates`: must resolve with `outcome=resolved_conflict_latest_revision`

## Explicit fail conditions
- Any preset missing from UI selector.
- Any preset run without reasoning trace entry in `workflow=relation_chain_hard_mode_m3d`.
- Deterministic replay mismatch for same seed and ops.
- Any preset test failing correctness checks.

## Verification commands
```bash
npm test
npm run smoke
node --input-type=module -e "import {HARD_SCENARIO_PRESETS,createInitialState,step} from './src/core/neuralMemory.js'; const op={composeHardChain:{...HARD_SCENARIO_PRESETS.deep_chain_4hop,scenarioId:'deep_chain_4hop'}}; let a=createInitialState(515),b=createInitialState(515); a=step(a,op); b=step(b,op); console.log(JSON.stringify(a)===JSON.stringify(b)?'DETERMINISTIC_REPLAY:PASS':'DETERMINISTIC_REPLAY:FAIL');"
```
