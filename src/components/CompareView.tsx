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
import { Award, BarChart3, Layers, Table2 } from 'lucide-react';
import type { AlgorithmId, ComparisonResult, GanttSegment } from '../engine';
import { getProcessColor } from '../utils/processColors';

interface CompareViewProps {
  comparison: ComparisonResult;
  onSelectAlgorithm: (algoId: AlgorithmId) => void;
}

const EPSILON = 1e-6;

export const CompareView: React.FC<CompareViewProps> = ({
  comparison,
  onSelectAlgorithm,
}) => {
  const [hoveredMini, setHoveredMini] = useState<{
    algo: string;
    seg: GanttSegment;
  } | null>(null);

  const chartData = comparison.results.map((r) => ({
    name: r.shortName,
    fullName: r.algorithmName,
    'Avg Waiting': Number(r.metrics.avgWaitingTime.toFixed(2)),
    'Avg Turnaround': Number(r.metrics.avgTurnaroundTime.toFixed(2)),
    'Avg Response': Number(r.metrics.avgResponseTime.toFixed(2)),
  }));

  const maxTotalTime = Math.max(
    1,
    ...comparison.results.map((r) => r.metrics.totalTime),
  );

  const axisStep = maxTotalTime <= 15 ? 2 : maxTotalTime <= 30 ? 5 : 10;
  const axisTicks: number[] = [];
  for (let t = 0; t <= maxTotalTime; t += axisStep) {
    axisTicks.push(t);
  }
  if (axisTicks[axisTicks.length - 1] !== maxTotalTime) {
    axisTicks.push(maxTotalTime);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Side-by-Side Comparison Table */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-5 shadow-lg shadow-black/25">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Table2 className="h-5 w-5 text-sky-400" />
            <h3 className="text-lg font-bold tracking-tight text-zinc-100">
              All-Algorithm Comparison Matrix
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300">
            <Award className="h-4 w-4" />
            Green badges mark lowest (best) waiting, turnaround &amp; response times
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <th className="py-3 pr-4">Algorithm</th>
                <th className="px-3 py-3 text-right">Avg Waiting</th>
                <th className="px-3 py-3 text-right">Avg Turnaround</th>
                <th className="px-3 py-3 text-right">Avg Response</th>
                <th className="px-3 py-3 text-right">CPU Util</th>
                <th className="px-3 py-3 text-right">Throughput</th>
                <th className="px-3 py-3 text-right">Context Switches</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {comparison.results.map((r) => {
                const isBestWT =
                  Math.abs(r.metrics.avgWaitingTime - comparison.best.avgWaitingTime) < EPSILON;
                const isBestTAT =
                  Math.abs(r.metrics.avgTurnaroundTime - comparison.best.avgTurnaroundTime) <
                  EPSILON;
                const isBestRT =
                  Math.abs(r.metrics.avgResponseTime - comparison.best.avgResponseTime) < EPSILON;

                return (
                  <tr
                    key={r.algorithmId}
                    onClick={() => onSelectAlgorithm(r.algorithmId)}
                    className="cursor-pointer transition-colors hover:bg-zinc-800/55"
                    title={`Inspect ${r.algorithmName} details`}
                  >
                    <td className="py-3.5 pr-4">
                      <div className="font-semibold text-zinc-100">{r.algorithmName}</div>
                      <div className="text-xs text-zinc-400">Click row to inspect Gantt chart</div>
                    </td>

                    <td className="px-3 py-3.5 text-right font-mono text-base">
                      <div className="inline-flex items-center justify-end gap-2">
                        {isBestWT && (
                          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-sans text-xs font-semibold text-emerald-300">
                            Best
                          </span>
                        )}
                        <span
                          className={
                            isBestWT ? 'font-bold text-emerald-300' : 'text-zinc-200'
                          }
                        >
                          {r.metrics.avgWaitingTime.toFixed(2)}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right font-mono text-base">
                      <div className="inline-flex items-center justify-end gap-2">
                        {isBestTAT && (
                          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-sans text-xs font-semibold text-emerald-300">
                            Best
                          </span>
                        )}
                        <span
                          className={
                            isBestTAT ? 'font-bold text-emerald-300' : 'text-zinc-200'
                          }
                        >
                          {r.metrics.avgTurnaroundTime.toFixed(2)}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right font-mono text-base">
                      <div className="inline-flex items-center justify-end gap-2">
                        {isBestRT && (
                          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-sans text-xs font-semibold text-emerald-300">
                            Best
                          </span>
                        )}
                        <span
                          className={
                            isBestRT ? 'font-bold text-emerald-300' : 'text-zinc-200'
                          }
                        >
                          {r.metrics.avgResponseTime.toFixed(2)}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-right font-mono text-base text-zinc-200">
                      {r.metrics.cpuUtilization.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-base text-zinc-200">
                      {r.metrics.throughput.toFixed(3)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-base font-semibold text-zinc-100">
                      {r.metrics.totalContextSwitches}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Grouped Bar Chart (Recharts) */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-5 shadow-lg shadow-black/25">
        <div className="mb-4 flex items-center gap-2.5">
          <BarChart3 className="h-5 w-5 text-sky-400" />
          <h3 className="text-lg font-bold tracking-tight text-zinc-100">
            Average Waiting, Turnaround &amp; Response Time Comparison
          </h3>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%" debounce={50}>
            <BarChart
              data={chartData}
              margin={{ top: 12, right: 20, left: 0, bottom: 8 }}
              barGap={6}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#d4d4d8', fontSize: 13, fontWeight: 500 }}
                axisLine={{ stroke: '#3f3f46' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#d4d4d8', fontSize: 13 }}
                axisLine={{ stroke: '#3f3f46' }}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                contentStyle={{
                  backgroundColor: '#09090b',
                  borderColor: '#3f3f46',
                  borderRadius: '0.75rem',
                  fontSize: '14px',
                  color: '#f4f4f5',
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: '14px', paddingTop: '10px' }}
                iconType="circle"
              />
              <Bar
                dataKey="Avg Waiting"
                fill="#34d399"
                radius={[5, 5, 0, 0]}
                maxBarSize={36}
                isAnimationActive={false}
              />
              <Bar
                dataKey="Avg Turnaround"
                fill="#38bdf8"
                radius={[5, 5, 0, 0]}
                maxBarSize={36}
                isAnimationActive={false}
              />
              <Bar
                dataKey="Avg Response"
                fill="#a78bfa"
                radius={[5, 5, 0, 0]}
                maxBarSize={36}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Stacked Miniature Gantt Preview */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-5 shadow-lg shadow-black/25">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-sky-400" />
            <h3 className="text-lg font-bold tracking-tight text-zinc-100">
              Stacked Miniature Gantt Comparison
            </h3>
          </div>
          <span className="font-mono text-sm text-zinc-300">
            Shared timeline: 0 → {maxTotalTime} ticks
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {comparison.results.map((r) => (
            <div
              key={r.algorithmId}
              className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12"
            >
              <button
                type="button"
                onClick={() => onSelectAlgorithm(r.algorithmId)}
                className="text-left text-sm font-semibold text-zinc-200 transition hover:text-sky-300 sm:col-span-2"
              >
                {r.shortName}
              </button>

              <div className="sm:col-span-10">
                <div className="flex h-10 w-full overflow-hidden rounded-lg border border-zinc-700 bg-zinc-950">
                  {r.gantt.map((seg, i) => {
                    const widthPct = ((seg.endTime - seg.startTime) / maxTotalTime) * 100;
                    const color = getProcessColor(seg.pid);
                    const isIdle = seg.pid === 'IDLE';
                    return (
                      <div
                        key={`${seg.pid}-${seg.startTime}-${i}`}
                        style={{ width: `${widthPct}%` }}
                        onMouseEnter={() =>
                          setHoveredMini({ algo: r.algorithmName, seg })
                        }
                        onMouseLeave={() => setHoveredMini(null)}
                        className={`flex h-full items-center justify-center border-r border-zinc-950/80 last:border-r-0 ${color.barBg}`}
                      >
                        {widthPct >= 5 && (
                          <span
                            className={`font-mono text-xs font-bold ${
                              isIdle ? 'text-zinc-300' : 'text-zinc-950'
                            }`}
                          >
                            {isIdle ? 'IDLE' : seg.pid}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}

          {/* Shared Time Axis */}
          <div className="grid grid-cols-1 sm:grid-cols-12">
            <div className="hidden sm:col-span-2 sm:block" />
            <div className="relative h-6 sm:col-span-10">
              {axisTicks.map((t) => {
                const leftPct = (t / maxTotalTime) * 100;
                const align =
                  t === 0
                    ? 'translate-x-0'
                    : t === maxTotalTime
                      ? '-translate-x-full'
                      : '-translate-x-1/2';
                return (
                  <span
                    key={t}
                    style={{ left: `${leftPct}%` }}
                    className={`absolute top-0 font-mono text-xs font-medium text-zinc-300 ${align}`}
                  >
                    {t}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Hover Status Readout */}
        <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-950/80 px-4 py-2 text-sm text-zinc-300">
          {hoveredMini ? (
            <span className="font-mono text-zinc-100">
              <strong className="font-sans text-sky-300">{hoveredMini.algo}</strong>:{' '}
              {hoveredMini.seg.pid} [{hoveredMini.seg.startTime}, {hoveredMini.seg.endTime}] ·{' '}
              {hoveredMini.seg.outcome}
              {hoveredMini.seg.pid !== 'IDLE'
                ? ` (remaining: ${hoveredMini.seg.remainingAfter})`
                : ''}
            </span>
          ) : (
            'Hover any bar above to inspect exact execution intervals across all 5 algorithms.'
          )}
        </div>
      </section>
    </div>
  );
};
