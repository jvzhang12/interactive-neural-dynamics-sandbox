import { HARD_SCENARIO_PRESETS, createInitialState, step } from '../src/core/neuralMemory.js';
import { createDemoSummary } from '../src/ui/demoSummary.js';

let state = createInitialState(42);
let timer = null;

const stateEl = document.getElementById('state');
const encodeText = document.getElementById('encodeText');
const cueText = document.getElementById('cueText');
const forkTraceId = document.getElementById('forkTraceId');
const forkText = document.getElementById('forkText');
const forkRetention = document.getElementById('forkRetention');
const chainSubject = document.getElementById('chainSubject');
const chainRelation = document.getElementById('chainRelation');
const chainBridge = document.getElementById('chainBridge');
const chainObject = document.getElementById('chainObject');
const statusEl = document.getElementById('status');
const runStateBadgeEl = document.getElementById('runStateBadge');
const summaryEl = document.getElementById('summary');
const timelineEl = document.getElementById('timeline');
const traceLogEl = document.getElementById('traceLog');
const reasoningTraceEl = document.getElementById('reasoningTrace');
const hardScenarioPresetEl = document.getElementById('hardScenarioPreset');


Object.values(HARD_SCENARIO_PRESETS).forEach((preset) => {
  const option = document.createElement('option');
  option.value = preset.id;
  option.textContent = preset.label;
  hardScenarioPresetEl.appendChild(option);
});

function setStatus(message, level = 'info') {
  statusEl.textContent = message;
  statusEl.className = level === 'warn' ? 'status warn' : 'status';
}

function setRunStateBadge(isRunning) {
  runStateBadgeEl.textContent = isRunning ? 'Running' : 'Paused';
  runStateBadgeEl.className = `badge ${isRunning ? 'running' : 'paused'}`;
}

function renderTimeline(rows = []) {
  if (!rows.length) {
    timelineEl.innerHTML = '<div class="help">No timeline data yet. Step the simulation to build drift history.</div>';
    return;
  }

  const lines = rows
    .map((entry) => `
      <tr>
        <td>${entry.tick}</td>
        <td>${entry.traceCount}</td>
        <td>${entry.forkCount}</td>
        <td>${entry.forksCreated}</td>
        <td>${entry.reasoningChainsCreated ?? 0}</td>
        <td>${entry.decayLoss.toFixed(3)}</td>
        <td>${entry.consolidationGain.toFixed(3)}</td>
        <td>${entry.interferenceLoss.toFixed(3)}</td>
        <td>${entry.netDrift.toFixed(3)}</td>
        <td>${entry.totalStrength.toFixed(3)}</td>
      </tr>
    `)
    .join('');

  timelineEl.innerHTML = `
    <table class="timeline-table">
      <thead>
        <tr>
          <th>Tick</th>
          <th>Traces</th>
          <th>Forks</th>
          <th>+Forks</th>
          <th>+Chains</th>
          <th>Decay</th>
          <th>Consol.</th>
          <th>Interf.</th>
          <th>Drift Δ</th>
          <th>Total Str.</th>
        </tr>
      </thead>
      <tbody>${lines}</tbody>
    </table>
  `;
}


function renderTraceLog(rows = []) {
  if (!rows.length) {
    traceLogEl.innerHTML = '<div class="help">No multi-step trace entries yet. Execute step actions to populate the operation trace log.</div>';
    return;
  }

  const lines = rows
    .slice(-10)
    .map((entry) => `
      <tr>
        <td>${entry.step}</td>
        <td>${entry.traceCount}</td>
        <td>${entry.operations.join(' → ')}</td>
        <td>${entry.recallTraceId ?? '—'}</td>
        <td>${entry.composedTraceId ?? '—'}</td>
        <td>${entry.strongestTraceId ?? '—'}</td>
      </tr>
    `)
    .join('');

  traceLogEl.innerHTML = `
    <table class="timeline-table">
      <thead>
        <tr>
          <th>Step</th>
          <th>Traces</th>
          <th>Operations</th>
          <th>Recall</th>
          <th>Composed</th>
          <th>Strongest</th>
        </tr>
      </thead>
      <tbody>${lines}</tbody>
    </table>
  `;
}

function renderReasoningTrace(rows = []) {
  if (!rows.length) {
    reasoningTraceEl.innerHTML = '<div class="help">No compositional chain yet. Use the M3-B controls to generate one.</div>';
    return;
  }

  const lines = rows.slice(-5).map((entry) => `
    <tr>
      <td>${entry.step}</td>
      <td>${entry.workflow}</td>
      <td>${entry.steps.join('<br/>')}</td>
      <td>${entry.conclusionTraceId ?? '—'}</td>
      <td>${entry.outcome ?? 'composed'}</td>
    </tr>
  `).join('');

  reasoningTraceEl.innerHTML = `
    <table class="timeline-table">
      <thead>
        <tr>
          <th>Step</th>
          <th>Workflow</th>
          <th>Reasoning chain</th>
          <th>Conclusion trace</th>
          <th>Outcome</th>
        </tr>
      </thead>
      <tbody>${lines}</tbody>
    </table>
  `;
}

function renderSummary() {
  const summary = createDemoSummary(state);
  summaryEl.innerHTML = [
    `<div><strong>Tick</strong> ${summary.tick}</div>`,
    `<div><strong>Trace count</strong> ${summary.traceCount}</div>`,
    `<div><strong>Root traces</strong> ${summary.rootCount}</div>`,
    `<div><strong>Fork count</strong> ${summary.forkCount}</div>`,
    `<div><strong>Forked sources</strong> ${summary.forkSourceCount}</div>`,
    `<div><strong>Latest fork</strong> ${summary.latestFork}</div>`,
    `<div><strong>Reasoning chains</strong> ${summary.reasoningChainCount}</div>`,
    `<div><strong>Latest composition</strong> ${summary.latestReasoning}</div>`,
    `<div><strong>Top recall</strong> ${summary.topRecall}</div>`,
    `<div><strong>Strongest trace</strong> ${summary.strongestTrace}</div>`,
    `<div><strong>Cumulative decay</strong> ${summary.cumulativeDecay.toFixed(3)}</div>`,
    `<div><strong>Cumulative consolidation</strong> ${summary.cumulativeConsolidation.toFixed(3)}</div>`,
    `<div><strong>Cumulative interference</strong> ${summary.cumulativeInterference.toFixed(3)}</div>`,
    `<div><strong>Timeline points</strong> ${summary.historyLength}</div>`
  ].join('');

  renderTimeline(summary.recentHistory);
  renderTraceLog(state.traceLog || []);
  renderReasoningTrace(state.reasoningLog || []);
}

function render() {
  stateEl.textContent = JSON.stringify(state, null, 2);
  renderSummary();
}

function tick(input = null) {
  state = step(state, input);
  render();
}

document.getElementById('stepBtn').onclick = () => {
  tick();
  setStatus('Stepped simulation.');
};

document.getElementById('encodeBtn').onclick = () => {
  const text = encodeText.value.trim();
  if (!text) {
    setStatus('Enter memory text before encoding.', 'warn');
    return;
  }
  tick({ encode: { text, salience: 0.7 } });
  encodeText.value = '';
  setStatus(`Encoded: "${text}"`);
};

document.getElementById('recallBtn').onclick = () => {
  const cue = cueText.value.trim();
  if (!cue) {
    setStatus('Enter a cue before recall.', 'warn');
    return;
  }
  tick({ cue });
  if (state.lastRecall) {
    setStatus(`Recall: "${state.lastRecall.text}" (${state.lastRecall.confidence.toFixed(3)})`);
  } else {
    setStatus('Recall attempted, but no trace was available.');
  }
};

document.getElementById('forkBtn').onclick = () => {
  const traceId = forkTraceId.value.trim();
  if (!traceId) {
    setStatus('Enter a source trace id to fork (e.g., T1-1).', 'warn');
    return;
  }

  const source = state.traces.find((trace) => trace.id === traceId);
  if (!source) {
    setStatus(`Trace "${traceId}" not found.`, 'warn');
    return;
  }

  const textValue = forkText.value.trim();
  const retentionRaw = forkRetention.value.trim();
  const retentionValue = retentionRaw ? Number(retentionRaw) : undefined;

  if (retentionRaw && (!Number.isFinite(retentionValue) || retentionValue < 0.05 || retentionValue > 1)) {
    setStatus('Retention must be a number between 0.05 and 1.00.', 'warn');
    return;
  }

  const beforeForkCount = state.traces.filter((trace) => trace.forkOf).length;
  tick({
    fork: {
      traceId,
      text: textValue || undefined,
      retention: retentionValue
    }
  });

  const forkedTrace = state.traces[state.traces.length - 1];
  const afterForkCount = state.traces.filter((trace) => trace.forkOf).length;
  const createdFork = forkedTrace?.forkOf === traceId && afterForkCount === beforeForkCount + 1;

  if (!createdFork) {
    setStatus(`Fork request for ${traceId} did not create a branch.`, 'warn');
    return;
  }

  forkTraceId.value = '';
  forkText.value = '';
  forkRetention.value = '';

  setStatus(`Forked ${traceId} → ${forkedTrace.id}${retentionValue ? ` (retention ${retentionValue.toFixed(2)})` : ''}.`);
};

document.getElementById('composeChainBtn').onclick = () => {
  const subject = chainSubject.value.trim();
  const relation = chainRelation.value.trim() || '->';
  const bridge = chainBridge.value.trim();
  const object = chainObject.value.trim();

  if (!subject || !bridge || !object) {
    setStatus('Subject, bridge, and object are required for chain composition.', 'warn');
    return;
  }

  tick({
    composeChain: {
      subject,
      relation,
      bridge,
      object
    }
  });

  const latest = (state.reasoningLog || [])[state.reasoningLog.length - 1];
  if (!latest) {
    setStatus('Composition request executed, but no reasoning chain was recorded.', 'warn');
    return;
  }

  setStatus(`Composed chain: ${latest.composedText} (${latest.conclusionTraceId}).`);
};


document.getElementById('hardModePresetBtn').onclick = () => {
  const selectedId = hardScenarioPresetEl.value;
  const preset = HARD_SCENARIO_PRESETS[selectedId];
  if (!preset) {
    setStatus('Select a valid hard scenario preset.', 'warn');
    return;
  }

  tick({ composeHardChain: { ...preset, scenarioId: preset.id } });

  const latest = (state.reasoningLog || [])[state.reasoningLog.length - 1];
  if (!latest || latest.workflow !== 'relation_chain_hard_mode_m3d') {
    setStatus('Hard mode preset ran, but no M3-D reasoning entry was recorded.', 'warn');
    return;
  }

  const outcome = latest.outcome || 'unknown';
  setStatus(`${preset.label} → ${outcome}${latest.composedText ? ` (${latest.composedText})` : ''}.`);
};

document.getElementById('runBtn').onclick = () => {
  if (timer !== null) return;
  timer = setInterval(() => tick(), 500);
  setRunStateBadge(true);
  setStatus('Auto-run started.');
};

document.getElementById('pauseBtn').onclick = () => {
  if (timer === null) return;
  clearInterval(timer);
  timer = null;
  setRunStateBadge(false);
  setStatus('Auto-run paused.');
};

document.getElementById('resetBtn').onclick = () => {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
  state = createInitialState(42);
  setRunStateBadge(false);
  setStatus('Simulation reset.');
  render();
};

setRunStateBadge(false);
setStatus('Ready.');
render();
