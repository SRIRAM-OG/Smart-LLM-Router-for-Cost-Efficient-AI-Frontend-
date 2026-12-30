'use client';

import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DUAL_LOCAL_MODELS, MTROUTER_MODELS, type ModelSpec, TOOL_LIFT_DATA } from '@/lib/research-data';
import { EmbeddingSpace3D } from './EmbeddingSpace3D';
import { TiltCard } from './TiltCard';

import { ProviderHealthPanel } from './ProviderHealthPanel';
export function ModelsView() {
  const [selectedModel, setSelectedModel] = useState<ModelSpec>(MTROUTER_MODELS[0]);

  return (
    <div className="space-y-6">
      <ProviderHealthPanel />

      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Model Pool &amp; 3D Embedding Space
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Inspect the 2-model local setup and 6-model MTRouter candidate pool spanning a 20× pricing range (Table 2 &amp; Figure 7).
        </p>
      </div>

      {/* 3D Embedding Space + Selected Model Detail */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EmbeddingSpace3D
            selectedModelId={selectedModel.id}
            onSelectModel={(model) => setSelectedModel(model)}
          />
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{selectedModel.provider}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{selectedModel.tier} tier</span>
            </div>

            <div className="mt-1 flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-sm"
                style={{ backgroundColor: selectedModel.color }}
              />
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {selectedModel.name}
              </h2>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {selectedModel.roleSummary}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-3 border-y border-slate-100 py-3.5 dark:border-slate-800">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Context</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                  {selectedModel.contextLabel}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">In / Out ($/M)</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                  ${selectedModel.inputPerM.toFixed(2)} / ${selectedModel.outputPerM.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">SW / HLE</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                  {selectedModel.swScore.toFixed(1)} / {selectedModel.hleAcc.toFixed(1)}%
                </p>
              </div>
            </div>

            {/* Tool Lift Profile Bars */}
            <div className="mt-4 space-y-2.5">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Tool Specialization Lift (1.0× = neutral)
              </p>
              {(
                [
                  ['search', 'Search'],
                  ['python', 'Python'],
                  ['browse', 'Browse'],
                  ['observation', 'Observation'],
                  ['object', 'Object'],
                  ['query', 'Query'],
                ] as const
              ).map(([key, label]) => {
                const lift = selectedModel.toolLift[key];
                const pct = Math.min(100, Math.round((lift / 2.1) * 100));
                return (
                  <div key={key} className="flex items-center gap-3 text-xs">
                    <span className="w-20 shrink-0 text-slate-600 dark:text-slate-400">{label}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: lift > 1.2 ? selectedModel.color : '#94A3B8',
                        }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] font-medium text-slate-700 tabular-nums dark:text-slate-300">
                      {lift.toFixed(2)}×
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-1.5">
            {MTROUTER_MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedModel(m)}
                className={`rounded-md border px-2 py-1.5 text-center text-[11px] font-medium transition-colors whitespace-nowrap ${
                  selectedModel.id === m.id
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {m.shortName}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dual Local Comparison Pair */}
      <section>
        <h2 className="mb-3 font-display text-base font-semibold text-slate-900 dark:text-white">
          Dual Local Router Setup (Project Abstract)
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {DUAL_LOCAL_MODELS.map((m) => (
            <TiltCard key={m.id} className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: m.color }}
                  />
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {m.name}
                  </h3>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  ~{m.vramGB} GB VRAM
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {m.roleSummary}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 font-mono text-xs text-slate-700 tabular-nums dark:border-slate-800 dark:text-slate-300">
                <span>Latency: {m.avgLatencyMs} ms</span>
                <span>Context: {m.contextLabel}</span>
                <span>Est. SW Score: {m.swScore}</span>
              </div>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* Figure 6: Tool Specialization Lift Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Emergent Tool &amp; Action Specialization (Figure 6)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Lift = P(model | tool) / P(model) · Values &gt; 1.0 indicate specialized over-selection for that tool type
        </p>
        <div className="mt-4 h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={TOOL_LIFT_DATA} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="tool" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 2.2]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="gpt5" name="GPT-5" fill="#3B82F6" radius={[2, 2, 0, 0]} />
              <Bar dataKey="deepseek" name="DeepSeek" fill="#F97316" radius={[2, 2, 0, 0]} />
              <Bar dataKey="kimi" name="Kimi-K2" fill="#EAB308" radius={[2, 2, 0, 0]} />
              <Bar dataKey="minimax" name="MiniMax" fill="#EC4899" radius={[2, 2, 0, 0]} />
              <Bar dataKey="gemini" name="Flash-Lite" fill="#8B5CF6" radius={[2, 2, 0, 0]} />
              <Bar dataKey="gptOss" name="GPT-OSS" fill="#10B981" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Table 2: Pricing Matrix */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Candidate Model Pool Pricing (Table 2 · OpenRouter Rates)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-2.5 font-medium">Model</th>
                <th className="px-4 py-2.5 font-medium">Provider</th>
                <th className="px-4 py-2.5 text-right font-medium">Context</th>
                <th className="px-4 py-2.5 text-right font-medium">Input $/1M</th>
                <th className="px-4 py-2.5 text-right font-medium">Output $/1M</th>
                <th className="px-5 py-2.5 text-right font-medium">SW / HLE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {MTROUTER_MODELS.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => setSelectedModel(m)}
                  className={`cursor-pointer transition-colors ${
                    selectedModel.id === m.id
                      ? 'bg-blue-50/70 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{m.name}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{m.provider}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{m.contextLabel}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">${m.inputPerM.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">${m.outputPerM.toFixed(2)}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">
                    {m.swScore.toFixed(1)} / {m.hleAcc.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
