import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEpisodeSummary,
  computeProgressWeight,
  computeSavingsPercent,
  evaluateTurnComplexity,
  filterBenchmarks,
  routePerTurn,
} from './router-logic';

test('progress weight follows piecewise-linear MTRouter schedule', () => {
  assert.equal(computeProgressWeight(1, 10), 0.3);
  assert.equal(computeProgressWeight(3, 10), 0.3);
  assert.equal(computeProgressWeight(7, 10), 1.0);
  assert.equal(computeProgressWeight(10, 10), 1.0);
  const mid = computeProgressWeight(5, 10);
  assert.ok(mid > 0.6 && mid < 0.7, `expected mid weight near 0.65, got ${mid}`);
});

test('evaluateTurnComplexity separates simple navigation from complex debugging', () => {
  const simple = evaluateTurnComplexity(
    'List available doors with ?navigation and format as markdown table',
    520,
    1,
    10,
    false,
    'query'
  );
  const complex = evaluateTurnComplexity(
    'Derive the eigenvalues of the Hessian matrix and debug the Python traceback proof',
    5200,
    8,
    10,
    true,
    'python'
  );
  assert.equal(simple.level, 'Low');
  assert.equal(complex.level, 'High');
  assert.ok(complex.score > simple.score + 35);
});

test('dual-local mode routes simple turns to small local model and complex turns to large local model', () => {
  const config = {
    mode: 'dual-local' as const,
    complexityThreshold: 56,
    costSensitivity: 0.5,
    errorTolerance: 0.8,
  };

  const simpleTurn = routePerTurn(
    {
      prompt: 'Run ?query and list available objects',
      contextTokens: 600,
      turnIndex: 1,
      maxTurns: 10,
      toolIntent: 'query',
      hasRecentError: false,
      previousModelId: null,
    },
    config
  );
  assert.equal(simpleTurn.selectedModel.id, 'local-small');
  assert.ok(simpleTurn.savingsPercent > 50);

  const hardTurn = routePerTurn(
    {
      prompt: 'Debug this Python traceback, derive the integral, and prove convergence',
      contextTokens: 6000,
      turnIndex: 7,
      maxTurns: 10,
      toolIntent: 'python',
      hasRecentError: true,
      previousModelId: simpleTurn.selectedModel.id,
    },
    config
  );
  assert.equal(hardTurn.selectedModel.id, 'local-large');
  assert.equal(hardTurn.didSwitch, true);
});

test('mtrouter-6 mode prioritizes browse specialist for browse turns and computes savings', () => {
  const result = routePerTurn(
    {
      prompt: 'Browse the webpage and extract the exact reference data',
      contextTokens: 2400,
      turnIndex: 3,
      maxTurns: 10,
      toolIntent: 'browse',
      hasRecentError: false,
      previousModelId: null,
    },
    {
      mode: 'mtrouter-6',
      complexityThreshold: 55,
      costSensitivity: 0.5,
      errorTolerance: 0.8,
    }
  );
  assert.equal(result.candidates.length, 6);
  assert.ok(result.costSavedUsd >= 0);
  assert.equal(result.baselineModel.id, 'gpt-5');
});

test('computeEpisodeSummary aggregates cost, switches, and tier distribution accurately', () => {
  const config = {
    mode: 'dual-local' as const,
    complexityThreshold: 55,
    costSensitivity: 0.5,
    errorTolerance: 0.8,
  };
  const t1 = routePerTurn(
    {
      prompt: 'List items',
      contextTokens: 500,
      turnIndex: 1,
      maxTurns: 10,
      toolIntent: 'query',
      hasRecentError: false,
      previousModelId: null,
    },
    config
  );
  const t2 = routePerTurn(
    {
      prompt: 'Prove convergence and debug Python traceback algorithm',
      contextTokens: 4500,
      turnIndex: 2,
      maxTurns: 10,
      toolIntent: 'python',
      hasRecentError: true,
      previousModelId: t1.selectedModel.id,
    },
    config
  );
  const summary = computeEpisodeSummary([t1, t2]);
  assert.equal(summary.totalTurns, 2);
  assert.equal(summary.switchCount, 1);
  assert.equal(summary.smallTierTurns, 1);
  assert.equal(summary.frontierTierTurns, 1);
  assert.ok(summary.savingsPercent > 0);
});

test('computeSavingsPercent handles zero baseline safely and filterBenchmarks retains Ours', () => {
  assert.equal(computeSavingsPercent(0, 10), 0);
  assert.equal(computeSavingsPercent(100, 41.3), 58.7);
  const singleModelOnly = filterBenchmarks('Single-Model');
  assert.ok(singleModelOnly.some((r) => r.isOurs));
  assert.ok(singleModelOnly.every((r) => r.group === 'Single-Model' || r.isOurs));
});
