# Interactive Neural Dynamics Sandbox

M3-C extends compositional reasoning with hard scenarios (distractors, noisy cues, conflicting branches, and wrong-bridge failure handling) while preserving deterministic replay for fixed seed + operations.

## Development

```bash
npm run dev
```

Serves the repository root at `http://localhost:4173/`.
Open UI at `http://localhost:4173/app/`.

## M3-C hard compositional workflow

1. In **Compositional reasoning chain (M3-B)** enter:
   - Subject (e.g. `Cortex`)
   - Relation (e.g. `activates`)
   - Bridge (e.g. `Thalamus`)
   - Object (e.g. `MotorOutput`)
2. Click **Compose 2-hop chain + Step**.
3. Optional: click **Run M3-C hard mode preset + Step** to inject hard scenario facts.
4. Validate output:
   - status shows hard-mode outcome and composed text (if successful),
   - state JSON includes hard traces (`reasoningRole`: distractor/noisy/conflict/hard-conclusion),
   - wrong-bridge scenarios record `outcome: failed_wrong_bridge` with no hard conclusion,
   - reasoning log entry uses workflow `relation_chain_hard_mode_m3c`.

## Verification commands

```bash
npm test
npm run smoke
node --input-type=module -e "import {createInitialState,step} from './src/core/neuralMemory.js'; const ops=[{composeHardChain:{subject:'Cortex',relation:'activates',bridge:'Thalamus',object:'MotorOutput',distractors:[{subject:'Amygdala',relation:'activates',object:'MotorOutput'}],noisyCues:[{subject:'Cortex',relation:'weakly-activates',object:'MotorOutput'}],conflicts:[{subject:'Cortex',relation:'activates',object:'AutonomicOutput',strength:0.61}]}}]; let a=createInitialState(303),b=createInitialState(303); for (const op of ops){a=step(a,op);b=step(b,op);} console.log(JSON.stringify(a)===JSON.stringify(b)?'DETERMINISTIC_REPLAY:PASS':'DETERMINISTIC_REPLAY:FAIL');"
```

See `MILESTONE_M3C.md` for binary gates and explicit fail conditions.
