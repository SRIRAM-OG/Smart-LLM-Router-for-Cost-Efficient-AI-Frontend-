export type RouterMode = 'dual-local' | 'mtrouter-6';
export type ModelTier = 'small' | 'mid' | 'frontier';
export type ToolIntent =
  | 'general'
  | 'search'
  | 'python'
  | 'browse'
  | 'observation'
  | 'object'
  | 'query';

export interface ModelSpec {
  id: string;
  name: string;
  shortName: string;
  provider: string;
  contextK: number;
  contextLabel: string;
  inputPerM: number; // USD per 1M input tokens
  outputPerM: number; // USD per 1M output tokens
  avgLatencyMs: number;
  vramGB: number;
  tier: ModelTier;
  color: string;
  roleSummary: string;
  swScore: number;
  hleAcc: number;
  // 3D embedding coordinates inspired by Figure 7 t-SNE cost-capability structure
  embedPos: [number, number, number];
  toolLift: Record<ToolIntent, number>;
}

export const DUAL_LOCAL_MODELS: ModelSpec[] = [
  {
    id: 'local-small',
    name: 'Small Local Model (7B–8B)',
    shortName: 'Small Local',
    provider: 'Local Inference',
    contextK: 32,
    contextLabel: '32K',
    inputPerM: 0.06,
    outputPerM: 0.14,
    avgLatencyMs: 280,
    vramGB: 6,
    tier: 'small',
    color: '#10B981',
    roleSummary: 'Fast, low-compute local model ideal for simple queries, formatting, navigation, and routine tool calls.',
    swScore: 31.4,
    hleAcc: 11.2,
    embedPos: [-2.8, -1.6, 0.9],
    toolLift: {
      general: 1.35,
      search: 1.12,
      python: 0.72,
      browse: 1.15,
      observation: 1.48,
      object: 1.42,
      query: 1.72,
    },
  },
  {
    id: 'local-large',
    name: 'Large Local Model (70B–120B)',
    shortName: 'Large Local',
    provider: 'Local Inference',
    contextK: 131,
    contextLabel: '131K',
    inputPerM: 0.65,
    outputPerM: 2.8,
    avgLatencyMs: 1420,
    vramGB: 48,
    tier: 'frontier',
    color: '#3B82F6',
    roleSummary: 'High-capacity local reasoning model invoked selectively for complex deduction, debugging, and error recovery.',
    swScore: 52.8,
    hleAcc: 25.4,
    embedPos: [2.7, 1.9, -0.8],
    toolLift: {
      general: 0.88,
      search: 1.15,
      python: 1.62,
      browse: 1.24,
      observation: 0.91,
      object: 1.08,
      query: 0.76,
    },
  },
];

// Exact Table 2 pricing + Figure 6 lift + Figure 7 embedding topology
export const MTROUTER_MODELS: ModelSpec[] = [
  {
    id: 'gpt-5',
    name: 'GPT-5',
    shortName: 'GPT-5',
    provider: 'OpenAI',
    contextK: 400,
    contextLabel: '400K',
    inputPerM: 1.25,
    outputPerM: 10.0,
    avgLatencyMs: 1850,
    vramGB: 0,
    tier: 'frontier',
    color: '#3B82F6',
    roleSummary: 'Frontier reasoning leader with highest single-model ScienceWorld (48.4) and HLE (25.1%) performance.',
    swScore: 48.4,
    hleAcc: 25.1,
    embedPos: [3.2, 2.3, -0.6],
    toolLift: {
      general: 1.18,
      search: 0.88,
      python: 1.51,
      browse: 1.02,
      observation: 0.85,
      object: 1.04,
      query: 0.68,
    },
  },
  {
    id: 'deepseek-v3.2',
    name: 'DeepSeek-V3.2',
    shortName: 'DeepSeek',
    provider: 'DeepSeek',
    contextK: 164,
    contextLabel: '164K',
    inputPerM: 0.27,
    outputPerM: 0.42,
    avgLatencyMs: 690,
    vramGB: 0,
    tier: 'mid',
    color: '#F97316',
    roleSummary: 'Strong math and search specialist; over-represented on HLE search calls (lift 1.66).',
    swScore: 13.1,
    hleAcc: 15.6,
    embedPos: [0.35, 0.95, 1.45],
    toolLift: {
      general: 1.08,
      search: 1.66,
      python: 1.19,
      browse: 0.84,
      observation: 1.12,
      object: 0.94,
      query: 1.25,
    },
  },
  {
    id: 'minimax-m2',
    name: 'MiniMax-M2',
    shortName: 'MiniMax',
    provider: 'MiniMax',
    contextK: 197,
    contextLabel: '197K',
    inputPerM: 0.2,
    outputPerM: 1.0,
    avgLatencyMs: 520,
    vramGB: 0,
    tier: 'mid',
    color: '#EC4899',
    roleSummary: 'Fast mid-tier executor specializing in ScienceWorld observation-heavy turns (lift 1.62).',
    swScore: -0.5,
    hleAcc: 7.8,
    embedPos: [-0.95, 0.25, 0.8],
    toolLift: {
      general: 0.92,
      search: 1.15,
      python: 0.81,
      browse: 0.96,
      observation: 1.62,
      object: 1.05,
      query: 0.91,
    },
  },
  {
    id: 'kimi-k2',
    name: 'Kimi-K2',
    shortName: 'Kimi-K2',
    provider: 'Moonshot AI',
    contextK: 131,
    contextLabel: '131K',
    inputPerM: 0.39,
    outputPerM: 1.9,
    avgLatencyMs: 840,
    vramGB: 0,
    tier: 'mid',
    color: '#EAB308',
    roleSummary: 'Balanced instruction follower; dominant specialist on HLE web browsing turns (lift 1.98).',
    swScore: 5.2,
    hleAcc: 11.4,
    embedPos: [1.15, 0.45, -1.6],
    toolLift: {
      general: 1.02,
      search: 0.96,
      python: 0.91,
      browse: 1.98,
      observation: 0.9,
      object: 0.95,
      query: 0.86,
    },
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Gemini-2.5-Flash-Lite',
    shortName: 'Flash-Lite',
    provider: 'Google',
    contextK: 1000,
    contextLabel: '1M',
    inputPerM: 0.1,
    outputPerM: 0.4,
    avgLatencyMs: 310,
    vramGB: 0,
    tier: 'small',
    color: '#8B5CF6',
    roleSummary: 'Ultra-low-cost 1M-context specialist; excels at long history and object interactions (lift 1.58).',
    swScore: 4.2,
    hleAcc: 5.6,
    embedPos: [-2.45, -1.25, -1.05],
    toolLift: {
      general: 1.12,
      search: 0.78,
      python: 0.62,
      browse: 1.06,
      observation: 1.05,
      object: 1.58,
      query: 1.12,
    },
  },
  {
    id: 'gpt-oss-120b',
    name: 'GPT-OSS-120B',
    shortName: 'GPT-OSS',
    provider: 'OpenAI OSS',
    contextK: 131,
    contextLabel: '131K',
    inputPerM: 0.09,
    outputPerM: 0.36,
    avgLatencyMs: 390,
    vramGB: 0,
    tier: 'small',
    color: '#10B981',
    roleSummary: 'Cheapest model in the pool ($0.09/$0.36 per 1M); dominant on ScienceWorld query actions (lift 1.81).',
    swScore: 26.6,
    hleAcc: 9.7,
    embedPos: [-2.05, -2.05, 1.35],
    toolLift: {
      general: 1.08,
      search: 0.74,
      python: 0.69,
      browse: 0.72,
      observation: 0.94,
      object: 0.98,
      query: 1.81,
    },
  },
];

export type BaselineGroup = 'Single-Model' | 'Single-Turn' | 'Multi-Turn' | 'Ours';

export interface BenchmarkRow {
  method: string;
  group: BaselineGroup;
  swTestScore: number;
  swTestStd: number;
  swTestCost: number;
  swOodScore: number;
  swOodStd: number;
  swOodCost: number;
  hleTestAcc: number;
  hleTestStd: number;
  hleTestCost: number;
  hleOodAcc: number;
  hleOodStd: number;
  hleOodCost: number;
  isOurs?: boolean;
}

// Exact data from Table 3 (ACL 2026 MTRouter paper)
export const BENCHMARK_TABLE: BenchmarkRow[] = [
  {
    method: 'GPT-5',
    group: 'Single-Model',
    swTestScore: 48.4,
    swTestStd: 2.1,
    swTestCost: 13.9,
    swOodScore: 4.9,
    swOodStd: 2.9,
    swOodCost: 47.6,
    hleTestAcc: 25.1,
    hleTestStd: 1.6,
    hleTestCost: 61.8,
    hleOodAcc: 34.8,
    hleOodStd: 2.2,
    hleOodCost: 65.3,
  },
  {
    method: 'DeepSeek-V3.2',
    group: 'Single-Model',
    swTestScore: 13.1,
    swTestStd: 2.0,
    swTestCost: 2.9,
    swOodScore: -4.2,
    swOodStd: 2.4,
    swOodCost: 22.8,
    hleTestAcc: 15.6,
    hleTestStd: 1.3,
    hleTestCost: 22.4,
    hleOodAcc: 28.7,
    hleOodStd: 1.6,
    hleOodCost: 22.2,
  },
  {
    method: 'MiniMax-M2',
    group: 'Single-Model',
    swTestScore: -0.5,
    swTestStd: 1.6,
    swTestCost: 3.2,
    swOodScore: 0.9,
    swOodStd: 2.3,
    swOodCost: 10.9,
    hleTestAcc: 7.8,
    hleTestStd: 1.4,
    hleTestCost: 18.1,
    hleOodAcc: 8.9,
    hleOodStd: 1.9,
    hleOodCost: 9.8,
  },
  {
    method: 'Kimi-K2',
    group: 'Single-Model',
    swTestScore: 5.2,
    swTestStd: 1.8,
    swTestCost: 2.5,
    swOodScore: 0.2,
    swOodStd: 2.1,
    swOodCost: 8.9,
    hleTestAcc: 11.4,
    hleTestStd: 1.2,
    hleTestCost: 12.0,
    hleOodAcc: 20.1,
    hleOodStd: 1.5,
    hleOodCost: 9.8,
  },
  {
    method: 'Gemini-2.5-Flash-Lite',
    group: 'Single-Model',
    swTestScore: 4.2,
    swTestStd: 1.7,
    swTestCost: 0.3,
    swOodScore: -2.1,
    swOodStd: 2.2,
    swOodCost: 1.5,
    hleTestAcc: 5.6,
    hleTestStd: 1.1,
    hleTestCost: 3.0,
    hleOodAcc: 8.4,
    hleOodStd: 1.5,
    hleOodCost: 2.1,
  },
  {
    method: 'GPT-OSS-120B',
    group: 'Single-Model',
    swTestScore: 26.6,
    swTestStd: 2.3,
    swTestCost: 0.5,
    swOodScore: 1.1,
    swOodStd: 2.7,
    swOodCost: 4.2,
    hleTestAcc: 9.7,
    hleTestStd: 1.0,
    hleTestCost: 0.7,
    hleOodAcc: 11.4,
    hleOodStd: 1.2,
    hleOodCost: 2.1,
  },
  {
    method: 'RouterDC',
    group: 'Single-Turn',
    swTestScore: 23.1,
    swTestStd: 2.4,
    swTestCost: 3.3,
    swOodScore: 5.5,
    swOodStd: 3.1,
    swOodCost: 2.5,
    hleTestAcc: 12.8,
    hleTestStd: 1.6,
    hleTestCost: 10.3,
    hleOodAcc: 17.9,
    hleOodStd: 2.1,
    hleOodCost: 13.5,
  },
  {
    method: 'EmbedLLM',
    group: 'Single-Turn',
    swTestScore: 30.4,
    swTestStd: 2.8,
    swTestCost: 5.6,
    swOodScore: 5.0,
    swOodStd: 3.4,
    swOodCost: 3.0,
    hleTestAcc: 24.8,
    hleTestStd: 2.0,
    hleTestCost: 61.4,
    hleOodAcc: 33.6,
    hleOodStd: 2.5,
    hleOodCost: 56.8,
  },
  {
    method: 'AvengersPro',
    group: 'Single-Turn',
    swTestScore: 36.8,
    swTestStd: 2.5,
    swTestCost: 4.1,
    swOodScore: 2.4,
    swOodStd: 3.2,
    swOodCost: 4.1,
    hleTestAcc: 23.7,
    hleTestStd: 1.8,
    hleTestCost: 47.5,
    hleOodAcc: 30.6,
    hleOodStd: 2.3,
    hleOodCost: 33.3,
  },
  {
    method: 'Random Router',
    group: 'Multi-Turn',
    swTestScore: 21.7,
    swTestStd: 4.5,
    swTestCost: 3.9,
    swOodScore: -8.1,
    swOodStd: 5.4,
    swOodCost: 20.3,
    hleTestAcc: 20.0,
    hleTestStd: 2.8,
    hleTestCost: 16.9,
    hleOodAcc: 23.8,
    hleOodStd: 3.4,
    hleOodCost: 14.7,
  },
  {
    method: 'LLM Router',
    group: 'Multi-Turn',
    swTestScore: 19.8,
    swTestStd: 3.8,
    swTestCost: 12.2,
    swOodScore: -0.4,
    swOodStd: 4.6,
    swOodCost: 28.3,
    hleTestAcc: 24.0,
    hleTestStd: 2.3,
    hleTestCost: 56.2,
    hleOodAcc: 36.0,
    hleOodStd: 2.8,
    hleOodCost: 35.6,
  },
  {
    method: 'Router-R1',
    group: 'Multi-Turn',
    swTestScore: 42.1,
    swTestStd: 3.6,
    swTestCost: 12.6,
    swOodScore: 2.1,
    swOodStd: 4.2,
    swOodCost: 21.0,
    hleTestAcc: 24.2,
    hleTestStd: 2.2,
    hleTestCost: 51.9,
    hleOodAcc: 35.1,
    hleOodStd: 2.6,
    hleOodCost: 60.7,
  },
  {
    method: 'OpenRouter',
    group: 'Multi-Turn',
    swTestScore: -26.4,
    swTestStd: 3.2,
    swTestCost: 3.0,
    swOodScore: -26.9,
    swOodStd: 3.8,
    swOodCost: 15.5,
    hleTestAcc: 18.3,
    hleTestStd: 2.1,
    hleTestCost: 138.5,
    hleOodAcc: 34.0,
    hleOodStd: 2.5,
    hleOodCost: 154.3,
  },
  {
    method: 'MTRouter (Ours)',
    group: 'Ours',
    swTestScore: 53.8,
    swTestStd: 3.2,
    swTestCost: 5.7,
    swOodScore: 9.9,
    swOodStd: 3.9,
    swOodCost: 16.3,
    hleTestAcc: 26.0,
    hleTestStd: 2.3,
    hleTestCost: 35.0,
    hleOodAcc: 38.6,
    hleOodStd: 3.0,
    hleOodCost: 31.2,
    isOurs: true,
  },
];

// Table 4: Ablation Study
export const ABLATION_ROWS = [
  { variant: 'MTRouter (full setting)', swScore: 53.8, swCi: 3.2, hleAcc: 26.0, hleCi: 2.3, highlight: true },
  { variant: 'Ridge instead of MLP', swScore: 49.1, swCi: 3.5, hleAcc: 23.4, hleCi: 2.2 },
  { variant: 'w/o Random-Router data', swScore: 47.2, swCi: 4.1, hleAcc: 22.6, hleCi: 2.1 },
  { variant: 'w/o error penalties', swScore: 48.5, swCi: 3.6, hleAcc: 23.8, hleCi: 2.1 },
  { variant: 'w/o routing history', swScore: 44.6, swCi: 3.8, hleAcc: 21.3, hleCi: 2.0 },
  { variant: 'Hardcoded model encoder', swScore: 41.3, swCi: 4.4, hleAcc: 19.7, hleCi: 2.1 },
];

// Table 8: Budget sensitivity
export const BUDGET_SENSITIVITY = [
  { budget: '0.5 × B', swScore: 45.2, swCost: 3.6, hleAcc: 20.6, hleCost: 23.4 },
  { budget: '1.0 × B', swScore: 53.8, swCost: 5.7, hleAcc: 26.0, hleCost: 35.0 },
  { budget: '2.0 × B', swScore: 55.6, swCost: 8.1, hleAcc: 27.3, hleCost: 44.8 },
];

// Table 9: Candidate-pool sensitivity
export const POOL_SENSITIVITY = [
  { pool: '2-model', swTest: 50.6, swCost: 8.9, hleTest: 25.4, hleCost: 45.2 },
  { pool: '6-model', swTest: 53.8, swCost: 5.7, hleTest: 26.0, hleCost: 35.0 },
  { pool: '8-model', swTest: 54.1, swCost: 5.3, hleTest: 25.8, hleCost: 34.2 },
];

// Table 10: History token budget
export const HISTORY_TOKEN_SENSITIVITY = [
  { maxTokens: '2,048', swScore: 49.3, hleAcc: 23.8 },
  { maxTokens: '4,096', swScore: 52.1, hleAcc: 25.3 },
  { maxTokens: '8,192', swScore: 53.8, hleAcc: 26.0 },
  { maxTokens: '16,384', swScore: 53.5, hleAcc: 26.2 },
];

// Figure 4: Error-triggered switching & recovery probabilities (%)
export const ERROR_BEHAVIOR_DATA = [
  {
    benchmark: 'ScienceWorld',
    mtSwitch: 14,
    r1Switch: 62,
    randomSwitch: 82,
    mtRecover: 80,
    r1Recover: 69,
    randomRecover: 67,
  },
  {
    benchmark: 'HLE',
    mtSwitch: 17,
    r1Switch: 34,
    randomSwitch: 75,
    mtRecover: 48,
    r1Recover: 38,
    randomRecover: 22,
  },
];

// Figure 3: Cumulative cost vs cumulative model switches (ScienceWorld)
export const SWITCH_COST_CURVE_SW = [
  { switches: 0, mtRouter: 0.0, routerR1: 0.0 },
  { switches: 2, mtRouter: 0.028, routerR1: 0.022 },
  { switches: 4, mtRouter: 0.062, routerR1: 0.045 },
  { switches: 5, mtRouter: 0.079, routerR1: 0.056 },
  { switches: 8, mtRouter: null, routerR1: 0.081 },
  { switches: 12, mtRouter: null, routerR1: 0.114 },
  { switches: 16, mtRouter: null, routerR1: 0.146 },
  { switches: 20, mtRouter: null, routerR1: 0.181 },
];

// Figure 5: Turn-by-turn usage composition (approximated smoothly from Figure 5 ScienceWorld / HLE)
export const TURN_USAGE_SW = [
  { turn: 'T1', gpt5: 51, deepseek: 16, gptOss: 8, kimi: 9, gemini: 10, minimax: 6 },
  { turn: 'T5', gpt5: 44, deepseek: 17, gptOss: 11, kimi: 10, gemini: 11, minimax: 7 },
  { turn: 'T10', gpt5: 38, deepseek: 16, gptOss: 14, kimi: 11, gemini: 12, minimax: 9 },
  { turn: 'T15', gpt5: 33, deepseek: 15, gptOss: 17, kimi: 12, gemini: 13, minimax: 10 },
  { turn: 'T20', gpt5: 30, deepseek: 14, gptOss: 20, kimi: 12, gemini: 13, minimax: 11 },
  { turn: 'T25', gpt5: 27, deepseek: 13, gptOss: 22, kimi: 13, gemini: 14, minimax: 11 },
  { turn: 'T30', gpt5: 25, deepseek: 12, gptOss: 24, kimi: 13, gemini: 15, minimax: 11 },
];

// Figure 6: Tool / Action specialization lift
export const TOOL_LIFT_DATA = [
  { tool: 'HLE Search', gpt5: 0.88, deepseek: 1.66, minimax: 1.15, kimi: 0.96, gemini: 0.78, gptOss: 0.74 },
  { tool: 'HLE Python', gpt5: 1.51, deepseek: 1.19, minimax: 0.81, kimi: 0.91, gemini: 0.62, gptOss: 0.69 },
  { tool: 'HLE Browse', gpt5: 1.02, deepseek: 0.84, minimax: 0.96, kimi: 1.98, gemini: 1.06, gptOss: 0.72 },
  { tool: 'SW Obs.', gpt5: 0.85, deepseek: 1.12, minimax: 1.62, kimi: 0.9, gemini: 1.05, gptOss: 0.94 },
  { tool: 'SW Object', gpt5: 1.04, deepseek: 0.94, minimax: 1.05, kimi: 0.95, gemini: 1.58, gptOss: 0.98 },
  { tool: 'SW Query', gpt5: 0.68, deepseek: 1.25, minimax: 0.91, kimi: 0.86, gemini: 1.12, gptOss: 1.81 },
];

// Structured Abstract sections from Updated_Per_Turn_Model_Router_Abstract_3afccb06.pdf
export const ABSTRACT_SECTIONS = [
  {
    index: '01',
    title: 'Background',
    body: 'The increasing use of Large Language Models (LLMs) in AI agents has created a need for cost-efficient inference. Running every request through a large model wastes computing resources, especially when a smaller model can complete the task.',
  },
  {
    index: '02',
    title: 'Problem Identified',
    body: 'AI agents handle requests with different levels of difficulty. Using a larger model for simple tasks increases computational workload, response latency, and operating cost without always producing a meaningful improvement in response quality.',
  },
  {
    index: '03',
    title: 'Why We Chose This Project',
    body: 'We chose this project to address the inefficiency of using the same high-capacity model for every agent interaction. We are interested in building an intelligent decision-making mechanism that matches model capability to the needs of each request.',
  },
  {
    index: '04',
    title: 'Proposed Solution',
    body: 'The proposed per-turn model router evaluates each incoming agent turn and selects between two locally hosted language models: a small model for simpler requests and a larger model for tasks requiring stronger reasoning.',
  },
  {
    index: '05',
    title: 'Working Principle',
    body: 'For each turn, the routing component assesses the request, chooses the appropriate local model, forwards the request for inference, and returns the generated response. This allows model selection to change dynamically from one turn to the next.',
  },
  {
    index: '06',
    title: 'Project Objectives',
    body: 'Our objectives are to reduce unnecessary use of the larger model, lower agent execution cost and latency, use local computing resources efficiently, and maintain acceptable response quality.',
  },
  {
    index: '07',
    title: 'Expected Outcome & Future Scope',
    body: 'We expect to demonstrate a practical trade-off between cost, speed, and response quality through comparisons with a larger-model-only baseline. In the future, the router can be improved through feedback-based decisions and more sophisticated complexity estimation.',
  },
];

export interface SampleTurnPreset {
  id: string;
  label: string;
  prompt: string;
  contextTokens: number;
  toolIntent: ToolIntent;
  hasRecentError: boolean;
  domain: string;
}

export const SAMPLE_TURN_PRESETS: SampleTurnPreset[] = [
  {
    id: 'preset-query',
    label: 'List valid actions',
    prompt: 'Run ?navigation and list available doors in the kitchen before picking up the beaker.',
    contextTokens: 640,
    toolIntent: 'query',
    hasRecentError: false,
    domain: 'ScienceWorld',
  },
  {
    id: 'preset-obs',
    label: 'Inspect observation',
    prompt: 'Summarize the latest sensor reading and confirm whether water temperature is below 100°C.',
    contextTokens: 1180,
    toolIntent: 'observation',
    hasRecentError: false,
    domain: 'ScienceWorld',
  },
  {
    id: 'preset-python',
    label: 'Debug Python proof',
    prompt: 'Derive the eigenvalues of the Hessian matrix, debug the Python traceback in scipy.optimize, and prove convergence for non-convex bounds.',
    contextTokens: 4850,
    toolIntent: 'python',
    hasRecentError: true,
    domain: 'HLE',
  },
  {
    id: 'preset-search',
    label: 'Research literature',
    prompt: 'Search for the exact thermal conductivity of annealed copper at 400K and compare two peer-reviewed references.',
    contextTokens: 2900,
    toolIntent: 'search',
    hasRecentError: false,
    domain: 'HLE',
  },
  {
    id: 'preset-browse',
    label: 'Extract webpage facts',
    prompt: 'Browse the API documentation page and extract the required JSON parameters and rate limits.',
    contextTokens: 3200,
    toolIntent: 'browse',
    hasRecentError: false,
    domain: 'HLE',
  },
  {
    id: 'preset-format',
    label: 'Format JSON output',
    prompt: 'Format the collected items into a clean two-column markdown table with exact units.',
    contextTokens: 920,
    toolIntent: 'general',
    hasRecentError: false,
    domain: 'Agent Utility',
  },
];

export const PDF_ATTACHMENTS = [
  {
    title: 'Updated Per-Turn Model Router Abstract',
    subtitle: 'Project Abstract · Dual Local Model (Small vs Larger)',
    href: '/assets/aistudio/Updated_Per_Turn_Model_Router_Abstract_3afccb06.pdf',
    pages: '1 page',
  },
  {
    title: 'MTRouter: Cost-Aware Multi-Turn LLM Routing',
    subtitle: 'Reference Paper · ACL 2026 (Zhang et al.)',
    href: '/assets/aistudio/AGT18_Per-turn_model_router_that_switches_between_a_small_and_a_larger_local_model_to_cut_agent_cost_08d6fe78.pdf',
    pages: '21 pages',
  },
];
