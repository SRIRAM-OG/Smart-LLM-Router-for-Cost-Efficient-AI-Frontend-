import { DUAL_LOCAL_MODELS, MTROUTER_MODELS } from '../research-data';
// Six runtime choices: two privately hosted locals and four provider-backed models.
// Research charts retain all six published historical cloud-model entries.
export const ROUTING_MODELS = [
  ...DUAL_LOCAL_MODELS,
  ...MTROUTER_MODELS.filter(model => [
    'gpt-5', 'deepseek-v3.2', 'gemini-2.5-flash-lite', 'gpt-oss-120b',
  ].includes(model.id)),
];
