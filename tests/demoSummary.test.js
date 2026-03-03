import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSummary, getStrongestTrace } from '../src/ui/demoSummary.js';

test('createDemoSummary returns compact defaults when no traces/recall', () => {
  const summary = createDemoSummary({ tick: 0, traces: [], lastRecall: null });
  assert.deepEqual(summary, {
    tick: 0,
    traceCount: 0,
    forkCount: 0,
    topRecall: '—',
    strongestTrace: '—'
  });
});

test('createDemoSummary picks strongest trace and formats top recall', () => {
  const state = {
    tick: 12,
    traces: [
      { id: 'T10-1', strength: 0.42, text: 'first' },
      { id: 'T11-2', strength: 0.78, text: 'second', forkOf: 'T10-1' }
    ],
    lastRecall: { text: 'second', confidence: 0.913 }
  };

  assert.equal(getStrongestTrace(state.traces)?.id, 'T11-2');
  assert.deepEqual(createDemoSummary(state), {
    tick: 12,
    traceCount: 2,
    forkCount: 1,
    topRecall: 'second (0.913)',
    strongestTrace: 'T11-2 (0.780)'
  });
});
