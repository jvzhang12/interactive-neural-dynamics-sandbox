import test from 'node:test';
import assert from 'node:assert/strict';
import { HARD_SCENARIO_PRESETS, createInitialState, forkTrace, step } from '../src/core/neuralMemory.js';

test('deterministic stepping with same seed and inputs', () => {
  const s1 = createInitialState(7);
  const s2 = createInitialState(7);

  const a1 = step(step(s1, { encode: { text: 'Book train tickets', salience: 0.8 } }), { cue: 'train' });
  const a2 = step(step(s2, { encode: { text: 'Book train tickets', salience: 0.8 } }), { cue: 'train' });

  assert.deepEqual(a1, a2);
});

test('recall returns top matching trace after encoding', () => {
  let s = createInitialState(11);
  s = step(s, { encode: { text: 'Reserve hotel near station', salience: 0.9 } });
  s = step(s, { cue: 'hotel' });

  assert.ok(s.lastRecall);
  assert.match(s.lastRecall.text, /hotel/i);
  assert.ok(s.lastRecall.confidence >= 0 && s.lastRecall.confidence <= 1);
});

test('consolidation makes older traces decay more slowly than fresh traces', () => {
  let s = createInitialState(3);
  s = step(s, { encode: { text: 'alpha memory', salience: 0.6 } });
  s = step(s); // age alpha
  s = step(s, { encode: { text: 'beta memory', salience: 0.6 } });

  const before = s.traces.map((t) => ({ id: t.id, strength: t.strength }));
  s = step(s);

  const alphaBefore = before.find((t) => t.id === 'T1-1').strength;
  const betaBefore = before.find((t) => t.id === 'T3-2').strength;
  const alphaAfter = s.traces.find((t) => t.id === 'T1-1').strength;
  const betaAfter = s.traces.find((t) => t.id === 'T3-2').strength;

  const alphaDecay = alphaBefore - alphaAfter;
  const betaDecay = betaBefore - betaAfter;

  assert.ok(alphaDecay < betaDecay, `expected older trace to decay less: alpha=${alphaDecay}, beta=${betaDecay}`);
});

test('interference penalizes overlapping traces more than non-overlapping traces', () => {
  let overlapState = createInitialState(5);
  overlapState = step(overlapState, { encode: { text: 'book train tickets', salience: 0.8 } });
  overlapState = step(overlapState, { encode: { text: 'train ticket booking', salience: 0.8 } });
  overlapState = step(overlapState);

  let controlState = createInitialState(5);
  controlState = step(controlState, { encode: { text: 'book train tickets', salience: 0.8 } });
  controlState = step(controlState, { encode: { text: 'water the garden', salience: 0.8 } });
  controlState = step(controlState);

  const overlapPrimary = overlapState.traces.find((t) => t.id === 'T1-1').strength;
  const controlPrimary = controlState.traces.find((t) => t.id === 'T1-1').strength;

  assert.ok(overlapPrimary < controlPrimary, `expected overlap(${overlapPrimary}) < control(${controlPrimary})`);
});

test('fork operation creates deterministic derived trace with parent linkage', () => {
  let s = createInitialState(21);
  s = step(s, { encode: { text: 'Plan Tuesday lab notes', salience: 0.8 } });
  s = step(s, { fork: { traceId: 'T1-1', text: 'Plan Tuesday lab notes (alt)' } });

  const forked = s.traces.find((trace) => trace.forkOf === 'T1-1');
  assert.ok(forked);
  assert.equal(forked.id, 'T2-2');
  assert.equal(forked.text, 'Plan Tuesday lab notes (alt)');
  assert.ok(forked.strength > 0);
  assert.equal(forked.age, 0);
});

test('direct fork helper is deterministic for identical states/options', () => {
  let a = createInitialState(55);
  let b = createInitialState(55);

  a = step(a, { encode: { text: 'alpha branch', salience: 0.7 } });
  b = step(b, { encode: { text: 'alpha branch', salience: 0.7 } });

  const fa = forkTrace(a, 'T1-1', { text: 'alpha branch (fork)', retention: 0.9 });
  const fb = forkTrace(b, 'T1-1', { text: 'alpha branch (fork)', retention: 0.9 });

  assert.deepEqual(fa, fb);
});


test('fork operation uses fallback text and clamped retention deterministically', () => {
  let s = createInitialState(33);
  s = step(s, { encode: { text: 'Primary branch task', salience: 0.9 } });
  s = step(s, { fork: { traceId: 'T1-1', retention: 9 } });

  const source = s.traces.find((trace) => trace.id === 'T1-1');
  const forked = s.traces.find((trace) => trace.forkOf === 'T1-1');

  assert.ok(source);
  assert.ok(forked);
  assert.equal(forked.text, 'Primary branch task [fork]');
  assert.ok(forked.strength > 0);
  assert.ok(forked.strength <= 1);
  assert.ok(forked.strength >= source.strength);
});

test('history timeline increments deterministically with drift effect fields', () => {
  let state = createInitialState(9);
  state = step(state, { encode: { text: 'train schedule', salience: 0.8 } });
  state = step(state, { encode: { text: 'train station', salience: 0.7 } });
  state = step(state, { fork: { traceId: 'T1-1', text: 'train schedule (fork)', retention: 0.9 } });

  assert.equal(state.history.length, 3);
  assert.deepEqual(state.history.map((entry) => entry.tick), [1, 2, 3]);

  const third = state.history[2];
  assert.equal(third.forksCreated, 1);
  assert.ok(third.decayLoss >= 0);
  assert.ok(third.consolidationGain >= 0);
  assert.ok(third.interferenceLoss >= 0);
  assert.equal(typeof third.netDrift, 'number');
  assert.equal(third.strongestTraceId, 'T1-1');
});

test('history timeline is deterministic for equivalent runs', () => {
  let a = createInitialState(77);
  let b = createInitialState(77);

  const inputs = [
    { encode: { text: 'alpha beta', salience: 0.8 } },
    { encode: { text: 'beta gamma', salience: 0.6 } },
    { cue: 'beta' },
    { fork: { traceId: 'T1-1', retention: 0.9 } },
    null
  ];

  for (const input of inputs) {
    a = step(a, input);
    b = step(b, input);
  }

  assert.deepEqual(a.history, b.history);
});

test('multi-step trace log is deterministic for identical seeded runs', () => {
  let a = createInitialState(101);
  let b = createInitialState(101);

  const inputs = [
    { encode: { text: 'map route', salience: 0.7 } },
    { fork: { traceId: 'T1-1', text: 'map route alt', retention: 0.9 } },
    { cue: 'route' },
    null
  ];

  for (const input of inputs) {
    a = step(a, input);
    b = step(b, input);
  }

  assert.deepEqual(a.traceLog, b.traceLog);
});

test('trace log invariants hold across multi-step reasoning loop', () => {
  let s = createInitialState(202);
  s = step(s, { encode: { text: 'prepare notebook', salience: 0.8 } });
  s = step(s, { cue: 'notebook' });
  s = step(s, { fork: { traceId: 'T1-1', retention: 0.95 } });

  assert.equal(s.traceLog.length, s.tick);

  s.traceLog.forEach((entry, idx) => {
    assert.equal(entry.step, idx + 1);
    assert.ok(Array.isArray(entry.operations));
    assert.ok(entry.operations[0] === 'decay');
    assert.ok(entry.operations.includes('dynamics'));
    assert.equal(typeof entry.traceCount, 'number');
    assert.ok(entry.traceCount >= 0);
    assert.equal(typeof entry.seedBefore, 'number');
    assert.equal(typeof entry.seedAfter, 'number');
  });

  assert.deepEqual(s.traceLog[0].operations, ['decay', 'encode', 'dynamics']);
  assert.deepEqual(s.traceLog[1].operations, ['decay', 'dynamics', 'recall']);
  assert.deepEqual(s.traceLog[2].operations, ['decay', 'fork', 'dynamics']);
});

test('composeRelationChain creates explicit 3-trace transitive reasoning workflow', () => {
  let s = createInitialState(404);
  s = step(s, {
    composeChain: {
      subject: 'Cortex',
      relation: 'activates',
      bridge: 'Thalamus',
      object: 'MotorOutput'
    }
  });

  assert.equal(s.reasoningLog.length, 1);
  const reasoning = s.reasoningLog[0];
  assert.equal(reasoning.workflow, 'relation_chain_2hop');
  assert.equal(reasoning.steps.length, 3);

  const [p1, p2] = reasoning.premiseTraceIds;
  const premise1 = s.traces.find((t) => t.id === p1);
  const premise2 = s.traces.find((t) => t.id === p2);
  const conclusion = s.traces.find((t) => t.id === reasoning.conclusionTraceId);

  assert.ok(premise1);
  assert.ok(premise2);
  assert.ok(conclusion);
  assert.deepEqual(conclusion.derivedFrom, [premise1.id, premise2.id]);
  assert.equal(conclusion.text, 'Cortex activates MotorOutput');
  assert.equal(conclusion.reasoningRole, 'conclusion');
  assert.ok(s.traceLog[0].operations.includes('compose-chain'));
});

test('compose chain workflow is deterministic for same seed and same operation sequence', () => {
  let a = createInitialState(909);
  let b = createInitialState(909);

  const ops = [
    { composeChain: { subject: 'A', relation: 'links', bridge: 'B', object: 'C' } },
    { cue: 'A links C' },
    { composeChain: { subject: 'Node1', relation: 'feeds', bridge: 'Node2', object: 'Node3' } }
  ];

  for (const op of ops) {
    a = step(a, op);
    b = step(b, op);
  }

  assert.deepEqual(a, b);
});


test('hard mode composition adds distractors/noisy/conflicts and remains deterministic', () => {
  const op = {
    composeHardChain: {
      subject: 'Cortex',
      relation: 'activates',
      bridge: 'Thalamus',
      object: 'MotorOutput',
      distractors: [
        { subject: 'Amygdala', relation: 'activates', object: 'MotorOutput' }
      ],
      noisyCues: [
        { subject: 'Cortex', relation: 'weakly-activates', object: 'MotorOutput' }
      ],
      conflicts: [
        { subject: 'Cortex', relation: 'activates', object: 'AutonomicOutput', strength: 0.62 }
      ]
    }
  };

  let a = createInitialState(303);
  let b = createInitialState(303);
  a = step(a, op);
  b = step(b, op);

  assert.deepEqual(a, b);
  const latest = a.reasoningLog[a.reasoningLog.length - 1];
  assert.equal(latest.workflow, 'relation_chain_hard_mode_m3d');
  assert.equal(latest.distractorCount, 1);
  assert.equal(latest.noisyCueCount, 1);
  assert.ok(a.traceLog[0].operations.includes('compose-hard-chain'));
});

test('hard mode fails with wrong bridge and does not emit composed conclusion', () => {
  let s = createInitialState(808);
  s = step(s, {
    composeHardChain: {
      subject: 'A',
      relation: 'links',
      bridge: 'B',
      secondHopBridge: 'X',
      object: 'C'
    }
  });

  const latest = s.reasoningLog[s.reasoningLog.length - 1];
  assert.equal(latest.outcome, 'failed_wrong_bridge');
  assert.equal(latest.conclusionTraceId, null);
  const hardConclusion = s.traces.find((t) => t.reasoningRole === 'hard-conclusion');
  assert.equal(hardConclusion, undefined);
});

test('hard mode conflict resolution prefers existing conflict when stronger than candidate', () => {
  let s = createInitialState(909);
  s = step(s, {
    composeHardChain: {
      subject: 'Cortex',
      relation: 'activates',
      bridge: 'Thalamus',
      object: 'MotorOutput',
      distractors: [{ subject: 'd1', relation: 'activates', object: 'x' }, { subject: 'd2', relation: 'activates', object: 'y' }],
      noisyCues: [
        { subject: 'n1', relation: 'activates', object: 'z' },
        { subject: 'n2', relation: 'activates', object: 'q' },
        { subject: 'n3', relation: 'activates', object: 'w' },
        { subject: 'n4', relation: 'activates', object: 'e' },
        { subject: 'n5', relation: 'activates', object: 'r' },
        { subject: 'n6', relation: 'activates', object: 't' },
        { subject: 'n7', relation: 'activates', object: 'u' }
      ],
      conflicts: [
        { subject: 'Cortex', relation: 'activates', object: 'AutonomicOutput', strength: 0.95 }
      ]
    }
  });

  const latest = s.reasoningLog[s.reasoningLog.length - 1];
  assert.equal(latest.outcome, 'resolved_conflict_to_existing');
  assert.equal(latest.conclusionTraceId, null);
  assert.ok(latest.conflictResolution.selected);
});


test('M3-D deep chain preset composes 4-hop conclusion and is deterministic', () => {
  const op = { composeHardChain: { ...HARD_SCENARIO_PRESETS.deep_chain_4hop, scenarioId: 'deep_chain_4hop' } };
  let a = createInitialState(515);
  let b = createInitialState(515);
  a = step(a, op);
  b = step(b, op);

  assert.deepEqual(a, b);
  const latest = a.reasoningLog[a.reasoningLog.length - 1];
  assert.equal(latest.chainHopCount, 4);
  assert.equal(latest.outcome, 'composed');
  assert.equal(latest.composedText, 'Cortex activates MotorOutput');
});

test('M3-D adversarial near-miss preset keeps target composition and records distractors', () => {
  let s = createInitialState(616);
  s = step(s, { composeHardChain: { ...HARD_SCENARIO_PRESETS.adversarial_near_miss, scenarioId: 'adversarial_near_miss' } });

  const latest = s.reasoningLog[s.reasoningLog.length - 1];
  assert.equal(latest.scenarioId, 'adversarial_near_miss');
  assert.ok(latest.distractorCount >= 3);
  assert.equal(latest.outcome, 'composed');
  assert.equal(latest.composedText, 'Hippocampus stabilizes RecallPlan');
});

test('M3-D contradictory branch updates resolve with latest revision policy', () => {
  let s = createInitialState(717);
  s = step(s, { composeHardChain: { ...HARD_SCENARIO_PRESETS.contradictory_branch_updates, scenarioId: 'contradictory_branch_updates' } });

  const latest = s.reasoningLog[s.reasoningLog.length - 1];
  assert.equal(latest.scenarioId, 'contradictory_branch_updates');
  assert.equal(latest.outcome, 'resolved_conflict_latest_revision');
  assert.equal(latest.conclusionTraceId, null);
  assert.equal(latest.conflictResolution.policy, 'latest_revision_wins');
});
