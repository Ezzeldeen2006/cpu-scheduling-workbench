import React from 'react';
import { Clock, Cpu, Gauge, GitCompareArrows, Timer, Zap } from 'lucide-react';
import type { AggregateMetrics } from '../engine';

interface KpiSummaryProps {
  metrics: AggregateMetrics;
}

export const KpiSummary: React.FC<KpiSummaryProps> = ({ metrics }) => {
  const cards = [
    {
      label: 'Avg Waiting Time',
      value: metrics.avgWaitingTime.toFixed(2),
      unit: 'ticks',
      icon: Clock,
      accent: 'text-emerald-300',
      iconColor: 'text-emerald-400',
    },
    {
      label: 'Avg Turnaround',
      value: metrics.avgTurnaroundTime.toFixed(2),
      unit: 'ticks',
      icon: Timer,
      accent: 'text-sky-300',
      iconColor: 'text-sky-400',
    },
    {
      label: 'Avg Response Time',
      value: metrics.avgResponseTime.toFixed(2),
      unit: 'ticks',
      icon: Zap,
      accent: 'text-violet-300',
      iconColor: 'text-violet-400',
    },
    {
      label: 'CPU Utilization',
      value: `${metrics.cpuUtilization.toFixed(1)}%`,
      unit: metrics.totalIdleTime > 0 ? `${metrics.totalIdleTime} ticks idle` : 'no idle time',
      icon: Cpu,
      accent: 'text-amber-300',
      iconColor: 'text-amber-400',
    },
    {
      label: 'Throughput',
      value: metrics.throughput.toFixed(3),
      unit: 'proc / tick',
      icon: Gauge,
      accent: 'text-cyan-300',
      iconColor: 'text-cyan-400',
    },
    {
      label: 'Context Switches',
      value: String(metrics.totalContextSwitches),
      unit: `across ${metrics.totalTime} ticks`,
      icon: GitCompareArrows,
      accent: 'text-rose-300',
      iconColor: 'text-rose-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-4 py-3.5 shadow-md shadow-black/25"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-zinc-300">
              <span className="truncate">{card.label}</span>
              <Icon className={`h-4 w-4 shrink-0 ${card.iconColor}`} />
            </div>
            <div className={`mt-1.5 font-mono text-2xl font-bold leading-tight ${card.accent}`}>
              {card.value}
            </div>
            <div className="mt-1 font-mono text-xs text-zinc-400">{card.unit}</div>
          </div>
        );
      })}
    </div>
  );
};
