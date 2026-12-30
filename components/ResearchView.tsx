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
import { ExternalLink, FileText } from 'lucide-react';
import {
  ABLATION_ROWS,
  ABSTRACT_SECTIONS,
  BUDGET_SENSITIVITY,
  ERROR_BEHAVIOR_DATA,
  HISTORY_TOKEN_SENSITIVITY,
  PDF_ATTACHMENTS,
  POOL_SENSITIVITY,
} from '@/lib/research-data';

type StudyTab = 'ablation' | 'budget' | 'pool' | 'history';

import { PolicyExplorer } from './PolicyExplorer';
export function ResearchView() {
  const [studyTab, setStudyTab] = useState<StudyTab>('ablation');

  return (
    <div className="space-y-6">
      <PolicyExplorer />

      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Research, Abstract &amp; Architecture
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Structured summary of the project abstract, MTRouter mathematical formulation, ablations, and source documents.
        </p>
      </div>

      {/* Main Aim Highlight + Source PDF Links */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">Main Project Aim</p>
          <p className="mt-2 font-display text-lg font-semibold leading-snug text-slate-900 dark:text-white">
            Reduce AI agent cost by intelligently switching between a small and a larger local LLM on
            each turn, without significantly compromising response quality.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-slate-800">
            <div className="rounded-lg bg-slate-50 p-3.5 dark:bg-slate-900/60">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Budgeted Objective (Eq. 1)
              </p>
              <p className="mt-1 font-mono text-xs text-slate-900 dark:text-slate-100">
                max E[S_final] s.t. Σ c_t ≤ B
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3.5 dark:bg-slate-900/60">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Inference Policy (Eq. 8)
              </p>
              <p className="mt-1 font-mono text-xs text-slate-900 dark:text-slate-100">
                a*_t = argmax s_θ(h_t, a)
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Project Reference Documents
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Open the original attached PDF papers directly
          </p>
          <div className="mt-4 space-y-3">
            {PDF_ATTACHMENTS.map((doc) => (
              <a
                key={doc.href}
                href={doc.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3.5 transition-colors hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-800 dark:hover:border-blue-600 dark:hover:bg-blue-950/30"
              >
                <div className="flex items-start gap-3">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{doc.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {doc.subtitle} · {doc.pages}
                    </p>
                  </div>
                </div>
                <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* 7-Section Structured Abstract */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Project Abstract Overview
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
          {ABSTRACT_SECTIONS.map((sec) => (
            <div key={sec.index} className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {sec.index}. {sec.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {sec.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Error Recovery Charts (Figure 4) + Ablation/Sensitivity Tabs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Error Tolerance &amp; Recovery (Figure 4)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            MTRouter switches less often on transient errors yet recovers more frequently
          </p>
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ERROR_BEHAVIOR_DATA} margin={{ top: 8, right: 10, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="benchmark" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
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
                <Bar dataKey="mtSwitch" name="MTRouter Switch %" fill="#2563EB" radius={[3, 3, 0, 0]} />
                <Bar dataKey="r1Switch" name="Router-R1 Switch %" fill="#94A3B8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="mtRecover" name="MTRouter Recover %" fill="#10B981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="r1Recover" name="Router-R1 Recover %" fill="#F59E0B" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Ablation &amp; Sensitivity Studies
            </h2>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              {(
                [
                  ['ablation', 'Ablation (T4)'],
                  ['budget', 'Budget (T8)'],
                  ['pool', 'Pool Size (T9)'],
                  ['history', 'History (T10)'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStudyTab(key)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    studyTab === key
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            {studyTab === 'ablation' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Variant</th>
                    <th className="px-4 py-2.5 text-right font-medium">SW Avg Score</th>
                    <th className="px-5 py-2.5 text-right font-medium">HLE Acc (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {ABLATION_ROWS.map((row) => (
                    <tr
                      key={row.variant}
                      className={row.highlight ? 'bg-blue-50/70 font-medium dark:bg-blue-950/30' : ''}
                    >
                      <td className="px-5 py-3 text-slate-900 dark:text-white">{row.variant}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {row.swScore.toFixed(1)} ± {row.swCi.toFixed(1)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">
                        {row.hleAcc.toFixed(1)} ± {row.hleCi.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {studyTab === 'budget' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Budget Cap</th>
                    <th className="px-4 py-2.5 text-right font-medium">SW Score</th>
                    <th className="px-4 py-2.5 text-right font-medium">SW Cost ($)</th>
                    <th className="px-4 py-2.5 text-right font-medium">HLE Acc (%)</th>
                    <th className="px-5 py-2.5 text-right font-medium">HLE Cost ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {BUDGET_SENSITIVITY.map((row) => (
                    <tr key={row.budget} className={row.budget === '1.0 × B' ? 'bg-blue-50/70 font-medium dark:bg-blue-950/30' : ''}>
                      <td className="px-5 py-3 font-mono">{row.budget}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{row.swScore.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">${row.swCost.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{row.hleAcc.toFixed(1)}%</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">${row.hleCost.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {studyTab === 'pool' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Candidate Pool</th>
                    <th className="px-4 py-2.5 text-right font-medium">SW Test</th>
                    <th className="px-4 py-2.5 text-right font-medium">SW Cost ($)</th>
                    <th className="px-4 py-2.5 text-right font-medium">HLE Test</th>
                    <th className="px-5 py-2.5 text-right font-medium">HLE Cost ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {POOL_SENSITIVITY.map((row) => (
                    <tr key={row.pool} className={row.pool === '6-model' ? 'bg-blue-50/70 font-medium dark:bg-blue-950/30' : ''}>
                      <td className="px-5 py-3 font-medium">{row.pool}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{row.swTest.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">${row.swCost.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{row.hleTest.toFixed(1)}%</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">${row.hleCost.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {studyTab === 'history' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">History Token Budget</th>
                    <th className="px-4 py-2.5 text-right font-medium">ScienceWorld Score</th>
                    <th className="px-5 py-2.5 text-right font-medium">HLE Accuracy (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {HISTORY_TOKEN_SENSITIVITY.map((row) => (
                    <tr key={row.maxTokens} className={row.maxTokens === '8,192' ? 'bg-blue-50/70 font-medium dark:bg-blue-950/30' : ''}>
                      <td className="px-5 py-3 font-mono">{row.maxTokens} tokens</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{row.swScore.toFixed(1)}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">{row.hleAcc.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
