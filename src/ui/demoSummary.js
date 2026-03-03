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
  const history = state.history || [];
  const reasoningLog = state.reasoningLog || [];
  const latestReasoning = reasoningLog[reasoningLog.length - 1] || null;
  const totals = history.reduce((acc, entry) => ({
    decayLoss: acc.decayLoss + (entry.decayLoss || 0),
    consolidationGain: acc.consolidationGain + (entry.consolidationGain || 0),
    interferenceLoss: acc.interferenceLoss + (entry.interferenceLoss || 0),
    forksCreated: acc.forksCreated + (entry.forksCreated || 0),
    reasoningChainsCreated: acc.reasoningChainsCreated + (entry.reasoningChainsCreated || 0)
  }), { decayLoss: 0, consolidationGain: 0, interferenceLoss: 0, forksCreated: 0, reasoningChainsCreated: 0 });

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
      : '—',
    historyLength: history.length,
    cumulativeDecay: Number(totals.decayLoss.toFixed(6)),
    cumulativeConsolidation: Number(totals.consolidationGain.toFixed(6)),
    cumulativeInterference: Number(totals.interferenceLoss.toFixed(6)),
    cumulativeForksCreated: totals.forksCreated,
    cumulativeReasoningChainsCreated: totals.reasoningChainsCreated,
    reasoningChainCount: reasoningLog.length,
    latestReasoning: latestReasoning ? latestReasoning.composedText : '—',
    recentHistory: history.slice(-8)
  };
}
