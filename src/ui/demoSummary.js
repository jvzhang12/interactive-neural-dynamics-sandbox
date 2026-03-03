export function getStrongestTrace(traces = []) {
  if (!traces.length) return null;
  return traces.reduce((best, trace) => (trace.strength > best.strength ? trace : best), traces[0]);
}

function getLatestFork(traces = []) {
  for (let i = traces.length - 1; i >= 0; i -= 1) {
    if (traces[i].forkOf) return traces[i];
  }
  return null;
}

export function createDemoSummary(state) {
  const strongest = getStrongestTrace(state.traces);
  const forkedTraces = state.traces.filter((trace) => trace.forkOf);
  const forkCount = forkedTraces.length;
  const rootCount = state.traces.length - forkCount;
  const latestFork = getLatestFork(state.traces);
  const forkSourceCount = new Set(forkedTraces.map((trace) => trace.forkOf)).size;

  return {
    tick: state.tick,
    traceCount: state.traces.length,
    rootCount,
    forkCount,
    forkSourceCount,
    latestFork: latestFork ? `${latestFork.id} ← ${latestFork.forkOf}` : '—',
    topRecall: state.lastRecall
      ? `${state.lastRecall.text} (${state.lastRecall.confidence.toFixed(3)})`
      : '—',
    strongestTrace: strongest
      ? `${strongest.id} (${strongest.strength.toFixed(3)})`
      : '—'
  };
}
