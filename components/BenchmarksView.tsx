'use client';

import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { Search } from 'lucide-react';
import { type BaselineGroup, SWITCH_COST_CURVE_SW } from '@/lib/research-data';
import { filterBenchmarks } from '@/lib/router-logic';

type DatasetKey = 'sw' | 'hle';
type SplitKey = 'test' | 'ood';

export function BenchmarksView() {
  const [dataset, setDataset] = useState<DatasetKey>('sw');
  const [split, setSplit] = useState<SplitKey>('test');
  const [group, setGroup] = useState<'All' | BaselineGroup>('All');
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    const filtered = filterBenchmarks(group);
    const q = search.trim().toLowerCase();
    if (!q) return filtered;
    return filtered.filter((r) => r.method.toLowerCase().includes(q) || r.group.toLowerCase().includes(q));
  }, [group, search]);

  const scatterPoints = useMemo(() => {
    const getXY = (r: (typeof rows)[number]) => {
      if (dataset === 'sw') {
        return split === 'test'
          ? { x: r.swTestCost, y: r.swTestScore }
          : { x: r.swOodCost, y: r.swOodScore };
      }
      return split === 'test'
        ? { x: r.hleTestCost, y: r.hleTestAcc }
        : { x: r.hleOodCost, y: r.hleOodAcc };
    };

    const ours = rows.filter((r) => r.isOurs).map((r) => ({ name: r.method, ...getXY(r) }));
    const baselines = rows.filter((r) => !r.isOurs).map((r) => ({ name: r.method, ...getXY(r) }));
    return { ours, baselines };
  }, [rows, dataset, split]);

  const metricLabel = dataset === 'sw' ? 'Score' : 'Accuracy (%)';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Benchmarks &amp; Pareto Results
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Exact Table 3 results comparing MTRouter against single-model, single-turn, and multi-turn baselines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/75 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setDataset('sw')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                dataset === 'sw'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              ScienceWorld
            </button>
            <button
              type="button"
              onClick={() => setDataset('hle')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                dataset === 'hle'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              HLE
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-200/75 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSplit('test')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                split === 'test'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Test (ID)
            </button>
            <button
              type="button"
              onClick={() => setSplit('ood')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                split === 'ood'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              OOD Split
            </button>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Cost–Quality Frontier ({dataset === 'sw' ? 'ScienceWorld' : 'HLE'} · {split.toUpperCase()})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Upper-left corner is optimal: higher {metricLabel.toLowerCase()} with lower total USD cost
          </p>
          <div className="mt-4 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, left: -10, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Total Cost"
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={metricLabel}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <ZAxis range={[64, 140]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as { name: string; x: number; y: number };
                    return (
                      <div className="rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-xs text-slate-100">
                        <p className="font-semibold">{d.name}</p>
                        <p className="mt-0.5 font-mono text-slate-300 tabular-nums">
                          {metricLabel}: {d.y} · Cost: ${d.x}
                        </p>
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Scatter name="Baselines" data={scatterPoints.baselines} fill="#64748B" />
                <Scatter name="MTRouter (Ours)" data={scatterPoints.ours} fill="#2563EB" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Cumulative Cost vs. Model Switches
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Figure 3 (ScienceWorld) · MTRouter reaches higher scores in ~5 switches vs. ~20 for Router-R1
          </p>
          <div className="mt-4 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={SWITCH_COST_CURVE_SW} margin={{ top: 10, right: 16, left: -6, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis
                  dataKey="switches"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  label={{ value: 'Switches', position: 'insideBottomRight', offset: -2, fontSize: 11, fill: '#64748B' }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v.toFixed(2)}`}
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
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="linear"
                  dataKey="mtRouter"
                  name="MTRouter (Score 53.8)"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  isAnimationActive={false}
                />
                <Line
                  type="linear"
                  dataKey="routerR1"
                  name="Router-R1 (Score 42.1)"
                  stroke="#10B981"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filterable Benchmark Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800/80">
            {(['All', 'Single-Model', 'Single-Turn', 'Multi-Turn'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  group === g
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter method name..."
              aria-label="Filter benchmark methods"
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Method</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 text-right font-medium">SW Test</th>
                <th className="px-4 py-3 text-right font-medium">SW Cost</th>
                <th className="px-4 py-3 text-right font-medium">HLE Test</th>
                <th className="px-4 py-3 text-right font-medium">HLE Cost</th>
                <th className="px-4 py-3 text-right font-medium">HLE OOD</th>
                <th className="px-5 py-3 text-right font-medium">OOD Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-slate-500">
                    No matching methods found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.method}
                    className={
                      row.isOurs
                        ? 'bg-blue-50/70 font-medium dark:bg-blue-950/30'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="px-5 py-3 text-slate-900 dark:text-white">{row.method}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{row.group}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums dark:text-slate-200">
                      {row.swTestScore.toFixed(1)} ± {row.swTestStd.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-600 tabular-nums dark:text-slate-400">
                      ${row.swTestCost.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums dark:text-slate-200">
                      {row.hleTestAcc.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-600 tabular-nums dark:text-slate-400">
                      ${row.hleTestCost.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800 tabular-nums dark:text-slate-200">
                      {row.hleOodAcc.toFixed(1)}%
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-slate-600 tabular-nums dark:text-slate-400">
                      ${row.hleOodCost.toFixed(1)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
