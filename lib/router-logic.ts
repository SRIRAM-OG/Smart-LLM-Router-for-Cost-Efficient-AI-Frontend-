import {
  BENCHMARK_TABLE,
  type BaselineGroup,
  type BenchmarkRow,
  DUAL_LOCAL_MODELS,
  MTROUTER_MODELS,
  type ModelSpec,
  type RouterMode,
  type ToolIntent,
} from './research-data';

export interface ComplexityBreakdown {
  score: number; // 0..100
  tokenFactor: number; // 0..1
  reasoningFactor: number; // 0..1
  errorPenalty: number; // 0..1
  turnProgress: number; // 0..1
  detectedSignals: string[];
  level: 'Low' | 'Moderate' | 'High';
}

export interface RoutingInput {
  prompt: string;
  contextTokens: number;
  turnIndex: number; // 1-indexed
  maxTurns: number;
  toolIntent: ToolIntent;
  hasRecentError: boolean;
  previousModelId: string | null;
}

export interface RoutingConfig {
  mode: RouterMode;
  complexityThreshold: number; // 0..100 (for dual-local switching)
  costSensitivity: number; // 0..1 (higher favors cheaper models)
  errorTolerance: number; // 0..1 (higher resists panic-switching on transient errors, like MTRouter)
}

export interface CandidateScore {
  model: ModelSpec;
  predictedUtility: number; // higher is better
  estimatedCostUsd: number;
  estimatedLatencyMs: number;
  toolLift: number;
}

export interface RoutedTurnResult {
  id: string;
  timestamp: string;
  turnIndex: number;
  prompt: string;
  toolIntent: ToolIntent;
  hasRecentError: boolean;
  mode: RouterMode;
  complexity: ComplexityBreakdown;
  selectedModel: ModelSpec;
  baselineModel: ModelSpec;
  candidates: CandidateScore[];
  estimatedCostUsd: number;
  baselineCostUsd: number;
  costSavedUsd: number;
  savingsPercent: number;
  estimatedLatencyMs: number;
  baselineLatencyMs: number;
  latencySavedMs: number;
  didSwitch: boolean;
  retainedDueToTolerance: boolean;
  rationale: string;
}

export interface EpisodeSummary {
  totalTurns: number;
  totalCostUsd: number;
  baselineCostUsd: number;
  costSavedUsd: number;
  savingsPercent: number;
  avgLatencyMs: number;
  baselineAvgLatencyMs: number;
  latencySavedPercent: number;
  switchCount: number;
  smallTierTurns: number;
  midTierTurns: number;
  frontierTierTurns: number;
  avgComplexity: number;
}

const HIGH_REASONING_TERMS = [
  'prove',
  'proof',
  'derive',
  'eigenvalue',
  'hessian',
  'traceback',
  'debug',
  'algorithm',
  'optimize',
  'architecture',
  'convergence',
  'differential',
  'theorem',
  'compare',
  'verify',
  'multi-step',
  'hypothesis',
  'quantum',
  'synthesis',
  'scipy',
  'regression',
  'integral',
  'matrix',
  'analyze',
  'exception',
  'non-convex',
  'peer-reviewed',
];

const LOW_COMPLEXITY_TERMS = [
  'list',
  'format',
  'table',
  'summarize',
  'summary',
  '?navigation',
  '?object',
  '?query',
  'look around',
  'inventory',
  'markdown',
  'rename',
  'count',
  'confirm',
  'extract',
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function estimateOutputTokens(prompt: string, complexityScore: number): number {
  const base = Math.max(80, Math.round(prompt.trim().split(/\s+/).filter(Boolean).length * 4.5));
  return clamp(Math.round(base + complexityScore * 5.2), 96, 1200);
}

export function calculateTokenCostUsd(
  model: ModelSpec,
  inputTokens: number,
  outputTokens: number
): number {
  const inputCost = (Math.max(0, inputTokens) / 1_000_000) * model.inputPerM;
  const outputCost = (Math.max(0, outputTokens) / 1_000_000) * model.outputPerM;
  return Number((inputCost + outputCost).toFixed(6));
}

/**
 * Computes piecewise-linear progress weight w((t+1)/T_max) from MTRouter Eq. 6
 * (p0=0.3, p1=0.7, w_min=0.3, w_max=1.0).
 */
export function computeProgressWeight(turnIndex: number, maxTurns: number): number {
  const safeMax = Math.max(1, maxTurns);
  const progress = clamp(turnIndex / safeMax, 0, 1);
  if (progress <= 0.3) return 0.3;
  if (progress >= 0.7) return 1.0;
  return 0.3 + ((progress - 0.3) / 0.4) * 0.7;
}

export function evaluateTurnComplexity(
  prompt: string,
  contextTokens: number,
  turnIndex: number,
  maxTurns: number,
  hasRecentError: boolean,
  toolIntent: ToolIntent
): ComplexityBreakdown {
  const lower = prompt.toLowerCase();
  const detectedSignals: string[] = [];

  let reasoningHits = 0;
  for (const term of HIGH_REASONING_TERMS) {
    if (lower.includes(term)) {
      reasoningHits += 1;
      if (detectedSignals.length < 4) detectedSignals.push(term);
    }
  }

  let simpleHits = 0;
  for (const term of LOW_COMPLEXITY_TERMS) {
    if (lower.includes(term)) {
      simpleHits += 1;
    }
  }

  const intentBoostMap: Record<ToolIntent, number> = {
    general: 0.0,
    query: -0.14,
    observation: -0.06,
    object: -0.04,
    browse: 0.14,
    search: 0.18,
    python: 0.34,
  };

  const tokenFactor = clamp(Math.log2(Math.max(256, contextTokens) / 256) / 6, 0, 1);
  const rawReasoning = clamp(0.28 + reasoningHits * 0.18 - simpleHits * 0.08 + intentBoostMap[toolIntent], 0.05, 1);
  const progressWeight = computeProgressWeight(turnIndex, maxTurns);
  const errorPenalty = hasRecentError ? clamp(0.32 + progressWeight * 0.48, 0, 1) : 0;

  const score = Math.round(
    clamp((rawReasoning * 0.58 + tokenFactor * 0.24 + errorPenalty * 0.26) * 100, 4, 99)
  );

  const level: ComplexityBreakdown['level'] =
    score >= 62 ? 'High' : score >= 36 ? 'Moderate' : 'Low';

  if (toolIntent !== 'general' && detectedSignals.length < 4) {
    detectedSignals.push(`${toolIntent} tool`);
  }
  if (hasRecentError && detectedSignals.length < 4) {
    detectedSignals.push('error recovery');
  }

  return {
    score,
    tokenFactor: Number(tokenFactor.toFixed(2)),
    reasoningFactor: Number(rawReasoning.toFixed(2)),
    errorPenalty: Number(errorPenalty.toFixed(2)),
    turnProgress: Number(clamp(turnIndex / Math.max(1, maxTurns), 0, 1).toFixed(2)),
    detectedSignals: detectedSignals.length > 0 ? detectedSignals : ['routine instruction'],
    level,
  };
}

export function routePerTurn(input: RoutingInput, config: RoutingConfig): RoutedTurnResult {
  const pool = config.mode === 'dual-local' ? DUAL_LOCAL_MODELS : MTROUTER_MODELS;
  const baselineModel = pool.reduce((max, model) =>
    model.outputPerM > max.outputPerM ? model : max
  );

  const complexity = evaluateTurnComplexity(
    input.prompt,
    input.contextTokens,
    input.turnIndex,
    input.maxTurns,
    input.hasRecentError,
    input.toolIntent
  );

  const outputTokens = estimateOutputTokens(input.prompt, complexity.score);
  const inputTokens = Math.max(120, input.contextTokens);

  const maxCost = Math.max(
    0.00001,
    ...pool.map((m) => calculateTokenCostUsd(m, inputTokens, outputTokens))
  );

  const candidates: CandidateScore[] = pool
    .map((model) => {
      const estCost = calculateTokenCostUsd(model, inputTokens, outputTokens);
      const normCost = estCost / maxCost;
      const toolLift = model.toolLift[input.toolIntent] ?? 1.0;

      // Capability affinity relative to task complexity
      const capabilityBase =
        model.tier === 'frontier' ? 0.96 : model.tier === 'mid' ? 0.64 : 0.36;

      // Small model gets higher efficiency bonus when complexity is low
      const complexityFit = 1 - Math.abs(capabilityBase - complexity.score / 100);

      // Weighted utility mirroring joint embedding outcome estimate s_hat(h_t, a)
      let utility =
        complexityFit * 0.56 +
        (capabilityBase * (complexity.score / 100)) * 0.24 +
        (toolLift - 0.7) * 0.22 -
        normCost * (0.14 + config.costSensitivity * 0.42);

      // Context length safety check
      if (inputTokens > model.contextK * 1000) {
        utility -= 0.5;
      }

      // Slight continuity bias to avoid unnecessary KV-cache thrashing
      if (input.previousModelId === model.id) {
        utility += 0.03 + config.errorTolerance * 0.06;
      }

      // Dynamic latency estimate scales modestly with context tokens
      const estLatencyMs = Math.round(
        model.avgLatencyMs * (0.85 + complexity.tokenFactor * 0.55)
      );

      return {
        model,
        predictedUtility: Number(utility.toFixed(3)),
        estimatedCostUsd: estCost,
        estimatedLatencyMs: estLatencyMs,
        toolLift,
      };
    })
    .sort((a, b) => b.predictedUtility - a.predictedUtility);

  let selectedCandidate = candidates[0];
  let retainedDueToTolerance = false;

  if (config.mode === 'dual-local') {
    const smallModel = DUAL_LOCAL_MODELS[0];
    const largeModel = DUAL_LOCAL_MODELS[1];
    const effectiveThreshold = clamp(
      config.complexityThreshold + (config.costSensitivity - 0.5) * 24,
      20,
      90
    );

    const wantsLarge = complexity.score >= effectiveThreshold;
    const prevWasSmall = input.previousModelId === smallModel.id;

    // Error tolerance keeps the small model during recoverable early errors
    if (
      wantsLarge &&
      input.hasRecentError &&
      prevWasSmall &&
      complexity.turnProgress < 0.55 &&
      config.errorTolerance >= 0.65 &&
      complexity.score < effectiveThreshold + 10
    ) {
      selectedCandidate = candidates.find((c) => c.model.id === smallModel.id) ?? candidates[0];
      retainedDueToTolerance = true;
    } else {
      const targetId = wantsLarge ? largeModel.id : smallModel.id;
      selectedCandidate = candidates.find((c) => c.model.id === targetId) ?? candidates[0];
    }
  } else {
    // In MTRouter-6 mode, apply error tolerance when switching after a transient early error
    if (
      input.hasRecentError &&
      input.previousModelId &&
      complexity.turnProgress < 0.5 &&
      config.errorTolerance >= 0.7
    ) {
      const prevCandidate = candidates.find((c) => c.model.id === input.previousModelId);
      if (prevCandidate && candidates[0].predictedUtility - prevCandidate.predictedUtility < 0.14) {
        selectedCandidate = prevCandidate;
        retainedDueToTolerance = true;
      }
    }
  }

  const baselineCostUsd = calculateTokenCostUsd(baselineModel, inputTokens, outputTokens);
  const baselineLatencyMs = Math.round(
    baselineModel.avgLatencyMs * (0.85 + complexity.tokenFactor * 0.55)
  );
  const costSavedUsd = Number(Math.max(0, baselineCostUsd - selectedCandidate.estimatedCostUsd).toFixed(6));
  const savingsPercent = computeSavingsPercent(baselineCostUsd, selectedCandidate.estimatedCostUsd);
  const latencySavedMs = Math.max(0, baselineLatencyMs - selectedCandidate.estimatedLatencyMs);
  const didSwitch =
    input.previousModelId !== null && input.previousModelId !== selectedCandidate.model.id;

  let rationale = '';
  if (retainedDueToTolerance) {
    rationale = `Retained ${selectedCandidate.model.shortName} despite a transient early error (tolerance ${Math.round(
      config.errorTolerance * 100
    )}%) to avoid unnecessary switch cost and preserve context cache.`;
  } else if (config.mode === 'dual-local') {
    rationale =
      selectedCandidate.model.tier === 'small'
        ? `Complexity ${complexity.score}/100 sits below threshold; routed to Small Local to cut compute and latency by ${latencySavedMs} ms.`
        : `Complexity ${complexity.score}/100 requires stronger reasoning (${complexity.detectedSignals.join(
            ', '
          )}); escalated to Large Local.`;
  } else {
    rationale = `Highest predicted outcome utility (${selectedCandidate.predictedUtility.toFixed(
      2
    )}) for ${input.toolIntent} intent (lift ${selectedCandidate.toolLift.toFixed(
      2
    )}×) while saving ${savingsPercent.toFixed(0)}% vs ${baselineModel.shortName}.`;
  }

  return {
    id: `turn-${Date.now()}-${input.turnIndex}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    turnIndex: input.turnIndex,
    prompt: input.prompt.trim(),
    toolIntent: input.toolIntent,
    hasRecentError: input.hasRecentError,
    mode: config.mode,
    complexity,
    selectedModel: selectedCandidate.model,
    baselineModel,
    candidates,
    estimatedCostUsd: selectedCandidate.estimatedCostUsd,
    baselineCostUsd,
    costSavedUsd,
    savingsPercent,
    estimatedLatencyMs: selectedCandidate.estimatedLatencyMs,
    baselineLatencyMs,
    latencySavedMs,
    didSwitch,
    retainedDueToTolerance,
    rationale,
  };
}

export function computeSavingsPercent(baseline: number, actual: number): number {
  if (baseline <= 0) return 0;
  return Number(clamp(((baseline - actual) / baseline) * 100, 0, 100).toFixed(1));
}

export function computeEpisodeSummary(turns: RoutedTurnResult[]): EpisodeSummary {
  if (turns.length === 0) {
    return {
      totalTurns: 0,
      totalCostUsd: 0,
      baselineCostUsd: 0,
      costSavedUsd: 0,
      savingsPercent: 0,
      avgLatencyMs: 0,
      baselineAvgLatencyMs: 0,
      latencySavedPercent: 0,
      switchCount: 0,
      smallTierTurns: 0,
      midTierTurns: 0,
      frontierTierTurns: 0,
      avgComplexity: 0,
    };
  }

  const totalCostUsd = turns.reduce((sum, t) => sum + t.estimatedCostUsd, 0);
  const baselineCostUsd = turns.reduce((sum, t) => sum + t.baselineCostUsd, 0);
  const totalLatency = turns.reduce((sum, t) => sum + t.estimatedLatencyMs, 0);
  const totalBaselineLatency = turns.reduce((sum, t) => sum + t.baselineLatencyMs, 0);
  const totalComplexity = turns.reduce((sum, t) => sum + t.complexity.score, 0);

  let smallTierTurns = 0;
  let midTierTurns = 0;
  let frontierTierTurns = 0;
  let switchCount = 0;

  for (const turn of turns) {
    if (turn.didSwitch) switchCount += 1;
    if (turn.selectedModel.tier === 'small') smallTierTurns += 1;
    else if (turn.selectedModel.tier === 'mid') midTierTurns += 1;
    else frontierTierTurns += 1;
  }

  const avgLatencyMs = Math.round(totalLatency / turns.length);
  const baselineAvgLatencyMs = Math.round(totalBaselineLatency / turns.length);

  return {
    totalTurns: turns.length,
    totalCostUsd: Number(totalCostUsd.toFixed(6)),
    baselineCostUsd: Number(baselineCostUsd.toFixed(6)),
    costSavedUsd: Number(Math.max(0, baselineCostUsd - totalCostUsd).toFixed(6)),
    savingsPercent: computeSavingsPercent(baselineCostUsd, totalCostUsd),
    avgLatencyMs,
    baselineAvgLatencyMs,
    latencySavedPercent: computeSavingsPercent(baselineAvgLatencyMs, avgLatencyMs),
    switchCount,
    smallTierTurns,
    midTierTurns,
    frontierTierTurns,
    avgComplexity: Math.round(totalComplexity / turns.length),
  };
}

export function filterBenchmarks(
  group: 'All' | BaselineGroup,
  rows: BenchmarkRow[] = BENCHMARK_TABLE
): BenchmarkRow[] {
  if (group === 'All') return rows;
  return rows.filter((row) => row.group === group || row.isOurs);
}

export function formatUsd(amount: number): string {
  if (amount === 0) return '$0.0000';
  if (amount < 0.01) return `$${amount.toFixed(5)}`;
  if (amount < 1) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(2)}`;
}
