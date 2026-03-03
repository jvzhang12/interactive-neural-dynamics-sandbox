export function getStrongestTrace(traces = []) {
  if (!traces.length) return null;
  return traces.reduce((best, trace) => (trace.strength > best.strength ? trace : best), traces[0]);
}

export function createDemoSummary(state) {
  const strongest = getStrongestTrace(state.traces);
  const forkCount = state.traces.filter((trace) => trace.forkOf).length;
  return {
    tick: state.tick,
    traceCount: state.traces.length,
    forkCount,
    topRecall: state.lastRecall
      ? `${state.lastRecall.text} (${state.lastRecall.confidence.toFixed(3)})`
      : '—',
    strongestTrace: strongest
      ? `${strongest.id} (${strongest.strength.toFixed(3)})`
      : '—'
  };
}
