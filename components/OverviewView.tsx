'use client';

import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Layers, ShieldCheck, Zap } from 'lucide-react';
import {
  BENCHMARK_TABLE,
  DUAL_LOCAL_MODELS,
  type RouterMode,
  TURN_USAGE_SW,
} from '@/lib/research-data';
import { RouterScene3D } from './RouterScene3D';
import { TiltCard } from './TiltCard';

interface OverviewViewProps {
  routerMode: RouterMode;
  onRouterModeChange: (mode: RouterMode) => void;
  activeDemoModelId: string;
  onNavigate: (view: 'simulator' | 'benchmarks' | 'models' | 'research') => void;
}

const COMP_DATA = [
  {
    name: 'GPT-5',
    swScore: BENCHMARK_TABLE.find((r) => r.method === 'GPT-5')?.swTestScore ?? 48.4,
    swCost: BENCHMARK_TABLE.find((r) => r.method === 'GPT-5')?.swTestCost ?? 13.9,
    hleAcc: BENCHMARK_TABLE.find((r) => r.method === 'GPT-5')?.hleTestAcc ?? 25.1,
    hleCost: BENCHMARK_TABLE.find((r) => r.method === 'GPT-5')?.hleTestCost ?? 61.8,
  },
  {
    name: 'Router-R1',
    swScore: BENCHMARK_TABLE.find((r) => r.method === 'Router-R1')?.swTestScore ?? 42.1,
    swCost: BENCHMARK_TABLE.find((r) => r.method === 'Router-R1')?.swTestCost ?? 12.6,
    hleAcc: BENCHMARK_TABLE.find((r) => r.method === 'Router-R1')?.hleTestAcc ?? 24.2,
    hleCost: BENCHMARK_TABLE.find((r) => r.method === 'Router-R1')?.hleTestCost ?? 51.9,
  },
  {
    name: 'AvengersPro',
    swScore: BENCHMARK_TABLE.find((r) => r.method === 'AvengersPro')?.swTestScore ?? 36.8,
    swCost: BENCHMARK_TABLE.find((r) => r.method === 'AvengersPro')?.swTestCost ?? 4.1,
    hleAcc: BENCHMARK_TABLE.find((r) => r.method === 'AvengersPro')?.hleTestAcc ?? 23.7,
    hleCost: BENCHMARK_TABLE.find((r) => r.method === 'AvengersPro')?.hleTestCost ?? 47.5,
  },
  {
    name: 'MTRouter',
    swScore: BENCHMARK_TABLE.find((r) => r.method === 'MTRouter (Ours)')?.swTestScore ?? 53.8,
    swCost: BENCHMARK_TABLE.find((r) => r.method === 'MTRouter (Ours)')?.swTestCost ?? 5.7,
    hleAcc: BENCHMARK_TABLE.find((r) => r.method === 'MTRouter (Ours)')?.hleTestAcc ?? 26.0,
    hleCost: BENCHMARK_TABLE.find((r) => r.method === 'MTRouter (Ours)')?.hleTestCost ?? 35.0,
  },
];

import { TelemetryPanel } from './TelemetryPanel';
export function OverviewView({
  routerMode,
  onRouterModeChange,
  activeDemoModelId,
  onNavigate,
}: OverviewViewProps) {
  const [chartBench, setChartBench] = useState<'sw' | 'hle'>('sw');
  const [previewNodeId, setPreviewNodeId] = useState<string>(activeDemoModelId);

  const effectiveActiveId =
    routerMode === 'dual-local'
      ? DUAL_LOCAL_MODELS.some((m) => m.id === previewNodeId)
        ? previewNodeId
        : 'local-small'
      : previewNodeId === 'local-small'
        ? 'gpt-oss-120b'
        : previewNodeId === 'local-large'
          ? 'gpt-5'
          : previewNodeId;

  const kpis = [
    {
      label: 'Cost Reduction vs. GPT-5',
      value: chartBench === 'sw' ? '58.7%' : '43.4%',
      detail: chartBench === 'sw' ? '$5.7 vs $13.9 total · SW Test' : '$35.0 vs $61.8 total · HLE Test',
    },
    {
      label: chartBench === 'sw' ? 'ScienceWorld Score' : 'HLE Accuracy',
      value: chartBench === 'sw' ? '53.8' : '26.0%',
      detail: chartBench === 'sw' ? '+5.4 pts vs GPT-5 · +11.7 vs R1' : '+0.9 pp vs GPT-5 · +1.8 vs R1',
    },
    {
      label: 'Episode Model Switches',
      value: chartBench === 'sw' ? '~5' : '~2 fewer',
      detail: chartBench === 'sw' ? 'vs ~20 switches in Router-R1' : 'Lower KV-cache overhead',
    },
    {
      label: 'Post-Error Recovery Rate',
      value: chartBench === 'sw' ? '80%' : '48%',
      detail: chartBench === 'sw' ? '90.2% stay on current model' : '80.9% stay on current model',
    },
  ];

  return (
    <div className="space-y-6">
      <TelemetryPanel />

      {/* Hero section: Headline, concise subheading, single primary CTA */}
      <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Per-Turn Model Routing Research Dashboard · Dual Local &amp; Multi-Model Pool
          </p>
          <h1
            className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            Smart LLM Router for Cost-Efficient AI
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[15px]">
            Dynamically switches each agent turn between a small, low-compute model and a larger
            reasoning model to cut inference cost and latency without sacrificing task quality.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('benchmarks')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Compare Benchmarks
          </button>
          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            Open Simulator
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Main 3D Interactive Viewport */}
      <section aria-label="Interactive 3D Router Architecture">
        <RouterScene3D
          mode={routerMode}
          activeModelId={effectiveActiveId}
          onModeChange={(nextMode) => {
            onRouterModeChange(nextMode);
            setPreviewNodeId(nextMode === 'dual-local' ? 'local-small' : 'deepseek-v3.2');
          }}
          heightClass="h-[390px] sm:h-[430px]"
          caption="Drag to orbit · Scroll to zoom · Toggle Dual Local or 6-Model Pool below"
        />

        {/* Quick node selector rail below canvas for tactile interactive preview */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-medium text-slate-500 dark:text-slate-400">
              Preview active route:
            </span>
            {routerMode === 'dual-local' ? (
              DUAL_LOCAL_MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPreviewNodeId(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    effectiveActiveId === m.id
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-xs"
                    style={{ backgroundColor: m.color }}
                  />
                  {m.shortName}
                </button>
              ))
            ) : (
              [
                { id: 'gpt-oss-120b', label: 'GPT-OSS', color: '#10B981' },
                { id: 'gemini-2.5-flash-lite', label: 'Flash-Lite', color: '#8B5CF6' },
                { id: 'minimax-m2', label: 'MiniMax', color: '#EC4899' },
                { id: 'deepseek-v3.2', label: 'DeepSeek', color: '#F97316' },
                { id: 'kimi-k2', label: 'Kimi-K2', color: '#EAB308' },
                { id: 'gpt-5', label: 'GPT-5', color: '#3B82F6' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPreviewNodeId(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    effectiveActiveId === m.id
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-xs"
                    style={{ backgroundColor: m.color }}
                  />
                  {m.label}
                </button>
              ))
            )}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setChartBench('sw')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                chartBench === 'sw'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              ScienceWorld
            </button>
            <button
              type="button"
              onClick={() => setChartBench('hle')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                chartBench === 'hle'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              HLE
            </button>
          </div>
        </div>
      </section>

      {/* Full-width 4-column KPI strip with tactile 3D tilt cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <TiltCard key={kpi.label} className="p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
              {kpi.value}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{kpi.detail}</p>
          </TiltCard>
        ))}
      </section>

      {/* 2-Column Analytical Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Performance vs. Total Cost ({chartBench === 'sw' ? 'ScienceWorld' : 'HLE'} Test)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Table 3 benchmark comparison · Higher score, lower USD cost
              </p>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={COMP_DATA} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  yAxisId="left"
                  dataKey={chartBench === 'sw' ? 'swScore' : 'hleAcc'}
                  name={chartBench === 'sw' ? 'Score' : 'Accuracy (%)'}
                  fill="#2563EB"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey={chartBench === 'sw' ? 'swCost' : 'hleCost'}
                  name="Total Cost ($)"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Structured Model Usage by Turn
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Figure 5 pattern · Frontier models handle early planning; lightweight models increase later
            </p>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TURN_USAGE_SW} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="turn" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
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
                <Area type="monotone" dataKey="gpt5" stackId="1" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.78} name="GPT-5" />
                <Area type="monotone" dataKey="deepseek" stackId="1" stroke="#F97316" fill="#F97316" fillOpacity={0.78} name="DeepSeek" />
                <Area type="monotone" dataKey="gptOss" stackId="1" stroke="#10B981" fill="#10B981" fillOpacity={0.78} name="GPT-OSS" />
                <Area type="monotone" dataKey="kimi" stackId="1" stroke="#EAB308" fill="#EAB308" fillOpacity={0.75} name="Kimi-K2" />
                <Area type="monotone" dataKey="gemini" stackId="1" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.72} name="Flash-Lite" />
                <Area type="monotone" dataKey="minimax" stackId="1" stroke="#EC4899" fill="#EC4899" fillOpacity={0.72} name="MiniMax" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Core Dual-Local Principle Summary Strip */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <TiltCard className="p-5">
          <Zap className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h3 className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
            01. Small Local Fast Path
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Simple lookups, formatting, and routine queries execute on the lightweight 7B–8B local
            model to reduce VRAM load and response latency.
          </p>
        </TiltCard>

        <TiltCard className="p-5">
          <Layers className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h3 className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
            02. Selective Large Escalation
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Multi-step reasoning, Python debugging, and complex synthesis escalate dynamically to the
            larger local model or frontier tier.
          </p>
        </TiltCard>

        <TiltCard className="p-5">
          <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
            03. Error-Aware Stability
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Trained with annealed error penalties across turn progress, avoiding knee-jerk switching
            on recoverable early errors.
          </p>
        </TiltCard>
      </section>
    </div>
  );
}
