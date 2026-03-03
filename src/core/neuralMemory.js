export function createInitialState(seed = 1) {
  return {
    tick: 0,
    seed,
    attention: 0.6,
    traces: [],
    lastRecall: null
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
  return traces.map((trace, idx) => {
    const consolidation = trace.age >= 2 ? 0.02 * attention : 0;
    const interference = traces.reduce((sum, other, j) => {
      if (idx === j) return sum;
      return sum + overlapScore(trace.text, other.text) * 0.03;
    }, 0);

    const nextStrength = Math.max(0, Math.min(1, trace.strength + consolidation - interference));
    return { ...trace, strength: Number(nextStrength.toFixed(6)) };
  });
}

export function step(state, input = null) {
  let next = {
    ...state,
    traces: state.traces.map((t) => ({ ...t, age: t.age + 1, strength: Math.max(0, t.strength * 0.98) }))
  };
  if (input?.encode) {
    next = encode(next, input.encode.text, input.encode.salience ?? 0.5);
  }
  if (input?.fork) {
    next = forkTrace(next, input.fork.traceId, {
      text: input.fork.text,
      retention: input.fork.retention
    });
  }

  next = {
    ...next,
    traces: applyDynamics(next.traces, next.attention)
  };

  let r = null;
  let seed = next.seed;
  if (input?.cue) {
    [r, seed] = recall(next, input.cue, seed);
  }

  return {
    ...next,
    seed,
    tick: next.tick + 1,
    lastRecall: r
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
