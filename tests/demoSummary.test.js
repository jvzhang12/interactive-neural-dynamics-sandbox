import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSummary, getStrongestTrace } from '../src/ui/demoSummary.js';

test('createDemoSummary returns compact defaults when no traces/recall', () => {
  const summary = createDemoSummary({ tick: 0, traces: [], lastRecall: null, history: [] });
  assert.deepEqual(summary, {
    tick: 0,
    traceCount: 0,
    rootCount: 0,
    forkCount: 0,
    forkSourceCount: 0,
    latestFork: '—',
    topRecall: '—',
    strongestTrace: '—',
    historyLength: 0,
    cumulativeDecay: 0,
    cumulativeConsolidation: 0,
    cumulativeInterference: 0,
    cumulativeForksCreated: 0,
    cumulativeReasoningChainsCreated: 0,
    reasoningChainCount: 0,
    latestReasoning: '—',
    recentHistory: []
  });
});

test('createDemoSummary exposes fork lineage, strongest trace, and drift totals', () => {
  const state = {
    tick: 12,
    traces: [
      { id: 'T10-1', strength: 0.42, text: 'first' },
      { id: 'T11-2', strength: 0.78, text: 'second', forkOf: 'T10-1' },
      { id: 'T12-3', strength: 0.52, text: 'third branch', forkOf: 'T10-1' }
    ],
    history: [
      { tick: 10, decayLoss: 0.01, consolidationGain: 0.02, interferenceLoss: 0.005, forksCreated: 0 },
      { tick: 11, decayLoss: 0.015, consolidationGain: 0.008, interferenceLoss: 0.007, forksCreated: 1 }
    ],
    lastRecall: { text: 'second', confidence: 0.913 },
    reasoningLog: []
  };

  assert.equal(getStrongestTrace(state.traces)?.id, 'T11-2');
  assert.deepEqual(createDemoSummary(state), {
    tick: 12,
    traceCount: 3,
    rootCount: 1,
    forkCount: 2,
    forkSourceCount: 1,
    latestFork: 'T12-3 ← T10-1',
    topRecall: 'second (0.913)',
    strongestTrace: 'T11-2 (0.780)',
    historyLength: 2,
    cumulativeDecay: 0.025,
    cumulativeConsolidation: 0.028,
    cumulativeInterference: 0.012,
    cumulativeForksCreated: 1,
    cumulativeReasoningChainsCreated: 0,
    reasoningChainCount: 0,
    latestReasoning: '—',
    recentHistory: state.history
  });
});
