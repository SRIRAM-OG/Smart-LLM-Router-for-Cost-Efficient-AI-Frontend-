'use client';

import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Play, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import {
  type RouterMode,
  SAMPLE_TURN_PRESETS,
  type ToolIntent,
} from '@/lib/research-data';
import {
  computeEpisodeSummary,
  formatUsd,
  routePerTurn,
  type RoutedTurnResult,
} from '@/lib/router-logic';
import { RouterScene3D } from './RouterScene3D';
import { TiltCard } from './TiltCard';
import { LiveRouterWorkbench } from './LiveRouterWorkbench';

interface SimulatorViewProps {
  routerMode: RouterMode;
  onRouterModeChange: (mode: RouterMode) => void;
  episode: RoutedTurnResult[];
  onAddTurn: (turn: RoutedTurnResult) => void;
  onAddTurns: (turns: RoutedTurnResult[]) => void;
  onClearEpisode: () => void;
}

const TOOL_OPTIONS: Array<{ value: ToolIntent; label: string }> = [
  { value: 'general', label: 'General' },
  { value: 'query', label: 'Query' },
  { value: 'observation', label: 'Observation' },
  { value: 'object', label: 'Object' },
  { value: 'search', label: 'Search' },
  { value: 'browse', label: 'Browse' },
  { value: 'python', label: 'Python' },
];

export function SimulatorView({
  routerMode,
  onRouterModeChange,
  episode,
  onAddTurn,
  onAddTurns,
  onClearEpisode,
}: SimulatorViewProps) {
  const [prompt, setPrompt] = useState(SAMPLE_TURN_PRESETS[0].prompt);
  const [contextTokens, setContextTokens] = useState(SAMPLE_TURN_PRESETS[0].contextTokens);
  const [toolIntent, setToolIntent] = useState<ToolIntent>(SAMPLE_TURN_PRESETS[0].toolIntent);
  const [hasRecentError, setHasRecentError] = useState(false);
  const [complexityThreshold, setComplexityThreshold] = useState(55);
  const [costSensitivity, setCostSensitivity] = useState(0.5);
  const [errorTolerance, setErrorTolerance] = useState(0.78);
  const [validationError, setValidationError] = useState<string | null>(null);

  const summary = useMemo(() => computeEpisodeSummary(episode), [episode]);
  const latestTurn = episode.length > 0 ? episode[episode.length - 1] : null;
  const activeModelId =
    latestTurn && latestTurn.mode === routerMode
      ? latestTurn.selectedModel.id
      : routerMode === 'dual-local'
        ? 'local-small'
        : 'deepseek-v3.2';

  const handleRouteTurn = () => {
    const trimmed = prompt.trim();
    if (trimmed.length < 4) {
      setValidationError('Enter an agent turn prompt of at least 4 characters.');
      return;
    }
    setValidationError(null);

    const prevModelId =
      latestTurn && latestTurn.mode === routerMode ? latestTurn.selectedModel.id : null;

    const result = routePerTurn(
      {
        prompt: trimmed,
        contextTokens,
        turnIndex: episode.length + 1,
        maxTurns: 12,
        toolIntent,
        hasRecentError,
        previousModelId: prevModelId,
      },
      {
        mode: routerMode,
        complexityThreshold,
        costSensitivity,
        errorTolerance,
      }
    );
    onAddTurn(result);
  };

  const handleRunDemoEpisode = () => {
    setValidationError(null);
    const demoTurns: RoutedTurnResult[] = [];
    let prevModelId: string | null =
      latestTurn && latestTurn.mode === routerMode ? latestTurn.selectedModel.id : null;

    SAMPLE_TURN_PRESETS.slice(0, 5).forEach((preset, i) => {
      const res = routePerTurn(
        {
          prompt: preset.prompt,
          contextTokens: preset.contextTokens,
          turnIndex: episode.length + i + 1,
          maxTurns: 12,
          toolIntent: preset.toolIntent,
          hasRecentError: preset.hasRecentError,
          previousModelId: prevModelId,
        },
        {
          mode: routerMode,
          complexityThreshold,
          costSensitivity,
          errorTolerance,
        }
      );
      demoTurns.push(res);
      prevModelId = res.selectedModel.id;
    });

    onAddTurns(demoTurns);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Per-Turn Router Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Test how incoming agent turns route between small and large models and measure cumulative cost savings.
          </p>
        </div>

        <div className="flex items-center gap-1 self-start rounded-lg bg-slate-200/75 p-0.5 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => onRouterModeChange('dual-local')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              routerMode === 'dual-local'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Dual Local (2-Model)
          </button>
          <button
            type="button"
            onClick={() => onRouterModeChange('mtrouter-6')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              routerMode === 'mtrouter-6'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            MTRouter Pool (6-Model)
          </button>
        </div>
      </div>

      <LiveRouterWorkbench />

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Input & Policy Controls */}
        <div className="space-y-5 xl:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Incoming Agent Turn
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Turn #{episode.length + 1}
              </span>
            </div>

            {/* Quick Presets */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SAMPLE_TURN_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setPrompt(preset.prompt);
                    setContextTokens(preset.contextTokens);
                    setToolIntent(preset.toolIntent);
                    setHasRecentError(preset.hasRecentError);
                    setValidationError(null);
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-blue-500 dark:hover:text-blue-300"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="mt-4">
              <label
                htmlFor="turn-prompt-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Turn prompt or observation
              </label>
              <textarea
                id="turn-prompt-input"
                rows={3}
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Describe the next agent action, reasoning question, or tool call..."
                className="mt-1.5 w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              {validationError && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                  {validationError}
                </p>
              )}
            </div>

            {/* Tool Intent & Error Flag */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tool-intent-select"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Tool / action intent
                </label>
                <select
                  id="tool-intent-select"
                  value={toolIntent}
                  onChange={(e) => setToolIntent(e.target.value as ToolIntent)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {TOOL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={hasRecentError}
                    onChange={(e) => setHasRecentError(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  Prior turn had format/tool error
                </label>
              </div>
            </div>

            {/* Context Tokens & Routing Sliders */}
            <div className="mt-5 space-y-3.5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="context-slider" className="font-medium text-slate-700 dark:text-slate-300">
                    History context tokens
                  </label>
                  <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                    {contextTokens.toLocaleString()} tok
                  </span>
                </div>
                <input
                  id="context-slider"
                  type="range"
                  min={256}
                  max={8192}
                  step={128}
                  value={contextTokens}
                  onChange={(e) => setContextTokens(Number(e.target.value))}
                  className="mt-1 w-full accent-blue-600"
                />
              </div>

              {routerMode === 'dual-local' && (
                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="threshold-slider" className="font-medium text-slate-700 dark:text-slate-300">
                      Escalation threshold (Small → Large)
                    </label>
                    <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                      {complexityThreshold}/100
                    </span>
                  </div>
                  <input
                    id="threshold-slider"
                    type="range"
                    min={25}
                    max={85}
                    step={1}
                    value={complexityThreshold}
                    onChange={(e) => setComplexityThreshold(Number(e.target.value))}
                    className="mt-1 w-full accent-blue-600"
                  />
                </div>
              )}

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="cost-slider" className="font-medium text-slate-700 dark:text-slate-300">
                    Cost sensitivity weight
                  </label>
                  <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                    {Math.round(costSensitivity * 100)}%
                  </span>
                </div>
                <input
                  id="cost-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={costSensitivity}
                  onChange={(e) => setCostSensitivity(Number(e.target.value))}
                  className="mt-1 w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="error-slider" className="font-medium text-slate-700 dark:text-slate-300">
                    Transient error tolerance
                  </label>
                  <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                    {Math.round(errorTolerance * 100)}%
                  </span>
                </div>
                <input
                  id="error-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={errorTolerance}
                  onChange={(e) => setErrorTolerance(Number(e.target.value))}
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRouteTurn}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                Route Turn
              </button>
              <button
                type="button"
                onClick={handleRunDemoEpisode}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Sparkles className="h-4 w-4" />
                Run 5-Turn Demo
              </button>
              <button
                type="button"
                onClick={onClearEpisode}
                disabled={episode.length === 0}
                aria-label="Clear episode log"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Latest Decision Breakdown */}
          {latestTurn && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Latest Routing Decision (Turn #{latestTurn.turnIndex})
                </h2>
                <span className="font-mono text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                  −{latestTurn.savingsPercent.toFixed(1)}% cost
                </span>
              </div>

              <div className="mt-2.5 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: latestTurn.selectedModel.color }}
                />
                <span>{latestTurn.selectedModel.name}</span>
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  · Complexity {latestTurn.complexity.score}/100 ({latestTurn.complexity.level})
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {latestTurn.rationale}
              </p>

              <div className="mt-4 h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={latestTurn.candidates.map((c) => ({
                      name: c.model.shortName,
                      utility: c.predictedUtility,
                      color: c.model.color,
                    }))}
                    layout="vertical"
                    margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={78}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Bar dataKey="utility" name="Predicted Utility" radius={[0, 4, 4, 0]}>
                      {latestTurn.candidates.map((c) => (
                        <Cell key={c.model.id} fill={c.model.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* Right: Live 3D Scene + Summary KPIs + Turn Log */}
        <div className="space-y-5 xl:col-span-7">
          <RouterScene3D
            mode={routerMode}
            activeModelId={activeModelId}
            heightClass="h-[340px]"
            compact
            caption={
              latestTurn
                ? `Turn #${latestTurn.turnIndex} routed · Saved ${latestTurn.latencySavedMs} ms vs ${latestTurn.baselineModel.shortName}`
                : 'Route a turn to animate the live decision path'
            }
          />

          {/* Live Episode Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <TiltCard className="p-4">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Episode Savings
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                {summary.savingsPercent.toFixed(1)}%
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                {formatUsd(summary.costSavedUsd)} saved
              </p>
            </TiltCard>

            <TiltCard className="p-4">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Avg Latency
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
                {summary.avgLatencyMs}ms
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                −{summary.latencySavedPercent.toFixed(0)}% vs baseline
              </p>
            </TiltCard>

            <TiltCard className="p-4">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Switches
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
                {summary.switchCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                across {summary.totalTurns} turns
              </p>
            </TiltCard>

            <TiltCard className="p-4">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Small / Large Mix
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
                {summary.smallTierTurns + summary.midTierTurns}/{summary.frontierTierTurns}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                efficient / frontier
              </p>
            </TiltCard>
          </div>

          {/* Turn-by-Turn Episode Log Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Episode Routing History
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {episode.length} {episode.length === 1 ? 'turn' : 'turns'} · Total {formatUsd(summary.totalCostUsd)}
              </span>
            </div>

            {episode.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <RotateCcw className="h-6 w-6 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  No turns routed yet
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                  Submit a turn prompt or click Run 5-Turn Demo to populate the routing log and measure savings vs. using the largest model for every turn.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full table-fixed text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                    <tr>
                      <th className="w-12 px-3 py-2.5 font-medium">Turn</th>
                      <th className="px-3 py-2.5 font-medium">Prompt</th>
                      <th className="w-32 px-3 py-2.5 font-medium">Model</th>
                      <th className="w-16 px-2.5 py-2.5 text-right font-medium">Score</th>
                      <th className="w-20 px-2.5 py-2.5 text-right font-medium">Cost</th>
                      <th className="w-16 px-3 py-2.5 text-right font-medium">Saved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {[...episode].reverse().map((turn) => (
                      <tr key={turn.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-2.5 font-mono text-slate-500 tabular-nums dark:text-slate-400">
                          #{turn.turnIndex}
                        </td>
                        <td className="truncate px-3 py-2.5 text-slate-800 dark:text-slate-200" title={turn.prompt}>
                          {turn.prompt}
                        </td>
                        <td className="truncate px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                          {turn.selectedModel.shortName}
                          {turn.didSwitch && (
                            <span className="ml-1 text-[10px] font-normal text-amber-600 dark:text-amber-400">
                              ·sw
                            </span>
                          )}
                          {turn.retainedDueToTolerance && (
                            <span className="ml-1 text-[10px] font-normal text-indigo-600 dark:text-indigo-400">
                              ·ret
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-mono text-slate-600 tabular-nums dark:text-slate-400">
                          {turn.complexity.score}
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-mono text-slate-700 tabular-nums dark:text-slate-300">
                          {formatUsd(turn.estimatedCostUsd)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                          −{turn.savingsPercent.toFixed(0)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
