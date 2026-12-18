import React, { useState } from 'react';
import { Calculator, ChevronDown, ChevronRight } from 'lucide-react';
import type { AlgorithmResult } from '../engine';
import { getProcessColor } from '../utils/processColors';

interface MetricsTableProps {
  result: AlgorithmResult;
}

export const MetricsTable: React.FC<MetricsTableProps> = ({ result }) => {
  const [expandedPid, setExpandedPid] = useState<string | null>(null);

  const toggleRow = (pid: string) => {
    setExpandedPid((prev) => (prev === pid ? null : pid));
  };

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-5 shadow-lg shadow-black/25">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-sky-400" />
          <h3 className="text-base font-semibold tracking-tight text-zinc-100">
            Per-Process Metrics &amp; Formula Inspector
          </h3>
        </div>
        <span className="text-sm text-zinc-400">
          Click any row to inspect substituted formulas
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <th className="w-7 py-3 pl-2"></th>
              <th className="py-3 pr-3">PID</th>
              <th className="px-2.5 py-3 text-right" title="Arrival Time">
                AT
              </th>
              <th className="px-2.5 py-3 text-right" title="Burst Time">
                BT
              </th>
              <th className="px-2.5 py-3 text-right" title="Priority (Lower = Higher)">
                Prio
              </th>
              <th className="px-2.5 py-3 text-right" title="First CPU Start Time">
                Start
              </th>
              <th className="px-2.5 py-3 text-right" title="Completion Time">
                CT
              </th>
              <th
                className="px-2.5 py-3 text-right text-sky-300"
                title="Turnaround Time = CT - AT"
              >
                TAT
              </th>
              <th
                className="px-2.5 py-3 text-right text-emerald-300"
                title="Waiting Time = TAT - BT"
              >
                WT
              </th>
              <th
                className="px-2.5 py-3 text-right text-violet-300"
                title="Response Time = Start - AT"
              >
                RT
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/70 font-mono">
            {result.processMetrics.map((m) => {
              const color = getProcessColor(m.pid);
              const isExpanded = expandedPid === m.pid;

              return (
                <React.Fragment key={m.pid}>
                  <tr
                    onClick={() => toggleRow(m.pid)}
                    className={`cursor-pointer transition-colors ${
                      isExpanded ? 'bg-zinc-800/80' : 'hover:bg-zinc-800/45'
                    }`}
                  >
                    <td className="py-3 pl-2 text-zinc-400">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-sky-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="inline-flex items-center gap-2 font-bold text-zinc-100">
                        <span className={`h-3 w-3 rounded-full ${color.dot}`} />
                        {m.pid}
                      </span>
                    </td>
                    <td className="px-2.5 py-3 text-right text-zinc-200">{m.arrivalTime}</td>
                    <td className="px-2.5 py-3 text-right text-zinc-200">{m.burstTime}</td>
                    <td className="px-2.5 py-3 text-right text-amber-300">{m.priority}</td>
                    <td className="px-2.5 py-3 text-right text-zinc-200">{m.firstStartTime}</td>
                    <td className="px-2.5 py-3 text-right font-semibold text-zinc-100">
                      {m.completionTime}
                    </td>
                    <td className="px-2.5 py-3 text-right font-bold text-sky-300">
                      {m.turnaroundTime}
                    </td>
                    <td className="px-2.5 py-3 text-right font-bold text-emerald-300">
                      {m.waitingTime}
                    </td>
                    <td className="px-2.5 py-3 text-right font-bold text-violet-300">
                      {m.responseTime}
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-zinc-950/85">
                      <td colSpan={10} className="px-4 py-3.5 font-sans">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5">
                            <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                              Turnaround (TAT = CT − AT)
                            </div>
                            <div className="mt-1 font-mono text-sm text-zinc-100">
                              {m.completionTime} − {m.arrivalTime} ={' '}
                              <span className="font-bold text-sky-300">{m.turnaroundTime}</span>
                            </div>
                          </div>

                          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
                            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                              Waiting (WT = TAT − BT)
                            </div>
                            <div className="mt-1 font-mono text-sm text-zinc-100">
                              {m.turnaroundTime} − {m.burstTime} ={' '}
                              <span className="font-bold text-emerald-300">{m.waitingTime}</span>
                            </div>
                          </div>

                          <div className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-3.5 py-2.5">
                            <div className="text-xs font-semibold uppercase tracking-wider text-violet-300">
                              Response (RT = Start − AT)
                            </div>
                            <div className="mt-1 font-mono text-sm text-zinc-100">
                              {m.firstStartTime} − {m.arrivalTime} ={' '}
                              <span className="font-bold text-violet-300">{m.responseTime}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>

          <tfoot>
            <tr className="border-t-2 border-zinc-700 bg-zinc-950/85 font-mono text-sm font-bold">
              <td className="py-3.5 pl-2"></td>
              <td className="py-3.5 pr-3 font-sans text-zinc-100" colSpan={6}>
                Averages ({result.processMetrics.length} processes)
              </td>
              <td className="px-2.5 py-3.5 text-right text-sky-300">
                {result.metrics.avgTurnaroundTime.toFixed(2)}
              </td>
              <td className="px-2.5 py-3.5 text-right text-emerald-300">
                {result.metrics.avgWaitingTime.toFixed(2)}
              </td>
              <td className="px-2.5 py-3.5 text-right text-violet-300">
                {result.metrics.avgResponseTime.toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
};
