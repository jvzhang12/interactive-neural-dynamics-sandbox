export function createInitialState(seed = 1) {
  return {
    tick: 0,
    seed,
    attention: 0.6,
    traces: [],
    lastRecall: null,
    history: [],
    traceLog: [],
    reasoningLog: []
  };
}

function nextRand(seed) {
  // deterministic LCG
  const next = (1664525 * seed + 1013904223) % 4294967296;
  return [next / 4294967296, next];
}

function nextTraceId(state) {
  return `T${state.tick + 1}-${state.traces.length + 1}`;
}

export function encode(state, text, salience = 0.5) {
  const normalized = String(text || "").trim();
  if (!normalized) return state;
  const trace = {
    id: nextTraceId(state),
    text: normalized,
    strength: Math.max(0.05, Math.min(1, salience)),
    age: 0
  };
  return { ...state, traces: [...state.traces, trace] };
}

export function forkTrace(state, traceId, options = {}) {
  const id = String(traceId || '').trim();
  if (!id) return state;

  const source = state.traces.find((trace) => trace.id === id);
  if (!source) return state;

  const forkRetention = Number.isFinite(options.retention)
    ? options.retention
    : 0.85;

  const text = String(options.text || '').trim() || `${source.text} [fork]`;

  const forkedTrace = {
    id: nextTraceId(state),
    text,
    strength: Number(Math.max(0.05, Math.min(1, source.strength * forkRetention)).toFixed(6)),
    age: 0,
    forkOf: source.id
  };

  return {
    ...state,
    traces: [...state.traces, forkedTrace]
  };
}

function makeRelationTraceText(subject, relation, object) {
  return `${subject} ${relation} ${object}`;
}

function toFactTrace(baseState, fact = {}, defaults = {}) {
  const subject = String(fact.subject || '').trim();
  const relation = String(fact.relation || defaults.relation || '->').trim() || '->';
  const object = String(fact.object || '').trim();
  if (!subject || !object) return null;

  return {
    id: nextTraceId(baseState),
    text: makeRelationTraceText(subject, relation, object),
    strength: Number(Math.max(0.05, Math.min(1, fact.strength ?? defaults.strength ?? 0.5)).toFixed(6)),
    age: 0,
    reasoningRole: defaults.reasoningRole || 'fact',
    relation,
    subject,
    object,
    ...(defaults.extra || {})
  };
}

export function composeRelationChain(state, composition = {}) {
  const subject = String(composition.subject || '').trim();
  const bridge = String(composition.bridge || '').trim();
  const object = String(composition.object || '').trim();
  const relation = String(composition.relation || '->').trim() || '->';

  if (!subject || !bridge || !object) {
    return [state, null];
  }

  const premise1 = {
    id: nextTraceId(state),
    text: makeRelationTraceText(subject, relation, bridge),
    strength: 0.82,
    age: 0,
    reasoningRole: 'premise',
    relation,
    subject,
    object: bridge
  };

  const withPremise1 = {
    ...state,
    traces: [...state.traces, premise1]
  };

  const premise2 = {
    id: nextTraceId(withPremise1),
    text: makeRelationTraceText(bridge, relation, object),
    strength: 0.8,
    age: 0,
    reasoningRole: 'premise',
    relation,
    subject: bridge,
    object
  };

  const withPremises = {
    ...withPremise1,
    traces: [...withPremise1.traces, premise2]
  };

  const conclusion = {
    id: nextTraceId(withPremises),
    text: makeRelationTraceText(subject, relation, object),
    strength: 0.92,
    age: 0,
    reasoningRole: 'conclusion',
    relation,
    subject,
    object,
    derivedFrom: [premise1.id, premise2.id],
    rule: 'transitive-composition-v1'
  };

  const reasoningEntry = {
    step: state.tick + 1,
    workflow: 'relation_chain_2hop',
    relation,
    subject,
    bridge,
    object,
    premiseTraceIds: [premise1.id, premise2.id],
    conclusionTraceId: conclusion.id,
    composedText: conclusion.text,
    steps: [
      `P1: ${premise1.text}`,
      `P2: ${premise2.text}`,
      `C: ${premise1.subject} ${relation} ${premise2.object}`
    ]
  };

  return [
    {
      ...withPremises,
      traces: [...withPremises.traces, conclusion],
      reasoningLog: [...(state.reasoningLog || []), reasoningEntry]
    },
    reasoningEntry
  ];
}


export function composeHardRelationScenario(state, scenario = {}) {
  const subject = String(scenario.subject || '').trim();
  const relation = String(scenario.relation || '->').trim() || '->';
  const bridge = String(scenario.bridge || '').trim();
  const object = String(scenario.object || '').trim();

  if (!subject || !bridge || !object) return [state, null];

  let next = { ...state, traces: [...state.traces] };
  const hardTraceIds = [];
  const steps = [];

  const premise1 = toFactTrace(next, { subject, relation, object: bridge, strength: 0.8 }, { reasoningRole: 'premise' });
  if (!premise1) return [state, null];
  next.traces.push(premise1);
  hardTraceIds.push(premise1.id);
  steps.push(`P1: ${premise1.text}`);

  const secondHopBridge = String(scenario.secondHopBridge || bridge).trim();
  const wrongBridge = secondHopBridge !== bridge;
  const premise2 = toFactTrace(
    next,
    { subject: secondHopBridge, relation, object, strength: wrongBridge ? 0.55 : 0.78 },
    { reasoningRole: wrongBridge ? 'premise-mismatch' : 'premise' }
  );
  if (premise2) {
    next.traces.push(premise2);
    hardTraceIds.push(premise2.id);
    steps.push(`P2: ${premise2.text}${wrongBridge ? ' [bridge mismatch]' : ''}`);
  }

  const distractors = Array.isArray(scenario.distractors) ? scenario.distractors : [];
  for (const d of distractors) {
    const trace = toFactTrace(next, d, { relation, strength: 0.46, reasoningRole: 'distractor' });
    if (!trace) continue;
    next.traces.push(trace);
    hardTraceIds.push(trace.id);
  }

  const noisyCues = Array.isArray(scenario.noisyCues) ? scenario.noisyCues : [];
  for (const noisy of noisyCues) {
    const trace = toFactTrace(next, noisy, { relation, strength: 0.41, reasoningRole: 'noisy' });
    if (!trace) continue;
    next.traces.push(trace);
    hardTraceIds.push(trace.id);
  }

  const conflicts = Array.isArray(scenario.conflicts) ? scenario.conflicts : [];
  const conflictTraces = [];
  for (const c of conflicts) {
    const trace = toFactTrace(next, c, { relation, strength: 0.58, reasoningRole: 'conflict' });
    if (!trace) continue;
    conflictTraces.push(trace);
    next.traces.push(trace);
    hardTraceIds.push(trace.id);
  }

  const supportStrength = (premise1?.strength || 0) + (premise2?.strength || 0);
  const bestConflict = conflictTraces
    .filter((trace) => trace.subject === subject && trace.relation === relation)
    .reduce((best, trace) => (!best || trace.strength > best.strength ? trace : best), null);

  const candidateScore = Number((supportStrength - noisyCues.length * 0.08 - distractors.length * 0.04).toFixed(6));
  const conflictScore = Number((bestConflict?.strength || 0).toFixed(6));

  let conclusion = null;
  let outcome = 'composed';
  if (wrongBridge) {
    outcome = 'failed_wrong_bridge';
    steps.push('C: blocked (bridge mismatch)');
  } else if (bestConflict && conflictScore >= candidateScore) {
    outcome = 'resolved_conflict_to_existing';
    steps.push(`C: conflict preferred (${bestConflict.text})`);
  } else {
    conclusion = {
      id: nextTraceId(next),
      text: makeRelationTraceText(subject, relation, object),
      strength: Number(Math.max(0.05, Math.min(1, 0.86 - noisyCues.length * 0.06 - distractors.length * 0.03)).toFixed(6)),
      age: 0,
      reasoningRole: 'hard-conclusion',
      relation,
      subject,
      object,
      derivedFrom: [premise1.id, premise2?.id].filter(Boolean),
      rule: 'transitive-hard-composition-v1',
      hardMode: true
    };
    next.traces.push(conclusion);
    hardTraceIds.push(conclusion.id);
    steps.push(`C: ${conclusion.text}`);
  }

  const reasoningEntry = {
    step: state.tick + 1,
    workflow: 'relation_chain_hard_mode_m3c',
    hardMode: true,
    relation,
    subject,
    bridge,
    object,
    secondHopBridge,
    premiseTraceIds: [premise1.id, premise2?.id].filter(Boolean),
    distractorCount: distractors.length,
    noisyCueCount: noisyCues.length,
    conflictTraceIds: conflictTraces.map((trace) => trace.id),
    hardTraceIds,
    outcome,
    conclusionTraceId: conclusion?.id ?? null,
    composedText: conclusion?.text ?? null,
    conflictResolution: {
      candidateScore,
      conflictScore,
      selected: conclusion ? 'candidate' : bestConflict?.id ?? null
    },
    steps
  };

  return [
    {
      ...next,
      reasoningLog: [...(state.reasoningLog || []), reasoningEntry]
    },
    reasoningEntry
  ];
}


function tokenize(text) {
  return new Set(
    String(text || "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
  );
}

function overlapScore(a, b) {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (!ta.size || !tb.size) return 0;

  let intersection = 0;
  for (const token of ta) {
    if (tb.has(token)) intersection += 1;
  }

  const union = new Set([...ta, ...tb]).size;
  return union ? intersection / union : 0;
}

function applyDynamics(traces, attention) {
  let consolidationGain = 0;
  let interferenceLoss = 0;

  const updated = traces.map((trace, idx) => {
    const consolidation = trace.age >= 2 ? 0.02 * attention : 0;
    const interference = traces.reduce((sum, other, j) => {
      if (idx === j) return sum;
      return sum + overlapScore(trace.text, other.text) * 0.03;
    }, 0);

    const nextStrength = Math.max(0, Math.min(1, trace.strength + consolidation - interference));
    const delta = nextStrength - trace.strength;
    if (delta > 0) consolidationGain += delta;
    if (delta < 0) interferenceLoss += -delta;
    return { ...trace, strength: Number(nextStrength.toFixed(6)) };
  });

  return {
    traces: updated,
    effects: {
      consolidationGain: Number(consolidationGain.toFixed(6)),
      interferenceLoss: Number(interferenceLoss.toFixed(6))
    }
  };
}

function sumStrength(traces = []) {
  return Number(traces.reduce((sum, trace) => sum + trace.strength, 0).toFixed(6));
}

function pushHistory(state, payload) {
  const entry = {
    tick: state.tick + 1,
    traceCount: payload.traces.length,
    forkCount: payload.traces.filter((trace) => trace.forkOf).length,
    forksCreated: payload.forksCreated,
    reasoningChainsCreated: payload.reasoningChainsCreated,
    totalStrength: payload.totalStrength,
    avgStrength: Number((payload.traces.length ? payload.totalStrength / payload.traces.length : 0).toFixed(6)),
    decayLoss: payload.decayLoss,
    consolidationGain: payload.consolidationGain,
    interferenceLoss: payload.interferenceLoss,
    netDrift: Number((payload.totalStrength - payload.prevTotalStrength).toFixed(6)),
    strongestTraceId: payload.strongestTraceId
  };

  return [...(state.history || []), entry];
}

function pushTraceLog(state, payload) {
  const entry = {
    step: state.tick + 1,
    seedBefore: payload.seedBefore,
    seedAfter: payload.seedAfter,
    traceCount: payload.traceCount,
    operations: payload.operations,
    recallTraceId: payload.recallTraceId,
    strongestTraceId: payload.strongestTraceId,
    composedTraceId: payload.composedTraceId
  };
  return [...(state.traceLog || []), entry];
}

export function step(state, input = null) {
  const prevTotalStrength = sumStrength(state.traces);
  const operations = ["decay"];
  const seedBefore = state.seed;

  let decayLoss = 0;
  let next = {
    ...state,
    traces: state.traces.map((t) => {
      const afterDecay = Math.max(0, t.strength * 0.98);
      decayLoss += Math.max(0, t.strength - afterDecay);
      return { ...t, age: t.age + 1, strength: afterDecay };
    })
  };

  if (input?.encode) {
    next = encode(next, input.encode.text, input.encode.salience ?? 0.5);
    operations.push("encode");
  }

  const beforeForkCount = next.traces.filter((trace) => trace.forkOf).length;
  if (input?.fork) {
    next = forkTrace(next, input.fork.traceId, {
      text: input.fork.text,
      retention: input.fork.retention
    });
    operations.push("fork");
  }
  const afterForkCount = next.traces.filter((trace) => trace.forkOf).length;

  const reasoningBefore = (next.reasoningLog || []).length;
  let reasoningEntry = null;
  if (input?.composeChain) {
    const [withComposition, entry] = composeRelationChain(next, input.composeChain);
    next = withComposition;
    reasoningEntry = entry;
    if (entry) {
      operations.push('compose-chain');
    }
  }

  if (input?.composeHardChain) {
    const [withHardComposition, entry] = composeHardRelationScenario(next, input.composeHardChain);
    next = withHardComposition;
    reasoningEntry = entry;
    if (entry) {
      operations.push('compose-hard-chain');
    }
  }
  const reasoningAfter = (next.reasoningLog || []).length;

  const dynamics = applyDynamics(next.traces, next.attention);
  next = {
    ...next,
    traces: dynamics.traces
  };
  operations.push("dynamics");

  let r = null;
  let seed = next.seed;
  if (input?.cue) {
    [r, seed] = recall(next, input.cue, seed);
    operations.push("recall");
  }

  const totalStrength = sumStrength(next.traces);
  const strongestTrace = next.traces.reduce((best, trace) => {
    if (!best || trace.strength > best.strength) return trace;
    return best;
  }, null);

  return {
    ...next,
    seed,
    tick: next.tick + 1,
    lastRecall: r,
    history: pushHistory(next, {
      traces: next.traces,
      forksCreated: Math.max(0, afterForkCount - beforeForkCount),
      reasoningChainsCreated: Math.max(0, reasoningAfter - reasoningBefore),
      prevTotalStrength,
      totalStrength,
      strongestTraceId: strongestTrace?.id ?? null,
      decayLoss: Number(decayLoss.toFixed(6)),
      consolidationGain: dynamics.effects.consolidationGain,
      interferenceLoss: dynamics.effects.interferenceLoss
    }),
    traceLog: pushTraceLog(next, {
      seedBefore,
      seedAfter: seed,
      traceCount: next.traces.length,
      operations,
      recallTraceId: r?.traceId ?? null,
      strongestTraceId: strongestTrace?.id ?? null,
      composedTraceId: reasoningEntry?.conclusionTraceId ?? null
    })
  };
}

export function recall(state, cue, seed = state.seed) {
  const c = String(cue || "").toLowerCase();
  const scored = state.traces
    .map((t) => {
      const overlap = t.text.toLowerCase().includes(c) ? 0.35 : 0;
      return { trace: t, score: t.strength + overlap - t.age * 0.01 };
    })
    .sort((a, b) => b.score - a.score);

  const [noise, nextSeed] = nextRand(seed);
  if (!scored.length) return [null, nextSeed];

  const top = scored[0];
  const confidence = Math.max(0, Math.min(1, top.score + (noise - 0.5) * 0.06));
  return [
    {
      traceId: top.trace.id,
      text: top.trace.text,
      confidence: Number(confidence.toFixed(3))
    },
    nextSeed
  ];
}
