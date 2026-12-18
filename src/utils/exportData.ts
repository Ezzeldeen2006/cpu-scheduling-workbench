import type { AlgorithmResult, ComparisonResult, Process } from '../engine';

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports the current workload, active algorithm results, and full 5-algorithm comparison as JSON.
 */
export function exportAsJSON(params: {
  scenarioName: string;
  processes: Process[];
  activeResult: AlgorithmResult;
  comparison: ComparisonResult;
}): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    scenario: params.scenarioName,
    inputProcesses: params.processes,
    activeAlgorithm: {
      name: params.activeResult.algorithmName,
      options: params.activeResult.options ?? {},
      metrics: params.activeResult.metrics,
      gantt: params.activeResult.gantt,
      processMetrics: params.activeResult.processMetrics,
    },
    comparisonSummary: params.comparison.results.map((r) => ({
      algorithm: r.algorithmName,
      ...r.metrics,
    })),
  };

  const slug = params.scenarioName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `cpu-scheduling-${slug}.json`,
    'application/json;charset=utf-8',
  );
}

/**
 * Exports either the active algorithm's per-process table or the 5-algorithm comparison table as CSV.
 */
export function exportAsCSV(params: {
  mode: 'single' | 'compare';
  scenarioName: string;
  activeResult: AlgorithmResult;
  comparison: ComparisonResult;
}): void {
  const slug = params.scenarioName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  if (params.mode === 'compare') {
    const headers = [
      'Algorithm',
      'Avg Waiting Time',
      'Avg Turnaround Time',
      'Avg Response Time',
      'CPU Utilization (%)',
      'Throughput (proc/unit)',
      'Context Switches',
      'Total Time',
    ];
    const rows = params.comparison.results.map((r) => [
      `"${r.algorithmName}"`,
      r.metrics.avgWaitingTime.toFixed(2),
      r.metrics.avgTurnaroundTime.toFixed(2),
      r.metrics.avgResponseTime.toFixed(2),
      r.metrics.cpuUtilization.toFixed(2),
      r.metrics.throughput.toFixed(4),
      String(r.metrics.totalContextSwitches),
      String(r.metrics.totalTime),
    ]);

    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    triggerDownload(csv, `cpu-scheduling-compare-${slug}.csv`, 'text/csv;charset=utf-8');
    return;
  }

  const headers = [
    'PID',
    'Arrival Time',
    'Burst Time',
    'Priority (Lower=Higher)',
    'First Start',
    'Completion Time (CT)',
    'Turnaround Time (TAT)',
    'Waiting Time (WT)',
    'Response Time (RT)',
  ];

  const rows = params.activeResult.processMetrics.map((m) => [
    m.pid,
    m.arrivalTime,
    m.burstTime,
    m.priority,
    m.firstStartTime,
    m.completionTime,
    m.turnaroundTime,
    m.waitingTime,
    m.responseTime,
  ]);

  const avgRow = [
    'AVERAGE',
    '',
    '',
    '',
    '',
    '',
    params.activeResult.metrics.avgTurnaroundTime.toFixed(2),
    params.activeResult.metrics.avgWaitingTime.toFixed(2),
    params.activeResult.metrics.avgResponseTime.toFixed(2),
  ];

  const csv = [
    `# Algorithm: ${params.activeResult.algorithmName} | Scenario: ${params.scenarioName}`,
    headers.join(','),
    ...rows.map((r) => r.join(',')),
    avgRow.join(','),
  ].join('\n');

  triggerDownload(
    csv,
    `cpu-scheduling-${params.activeResult.algorithmId}-${slug}.csv`,
    'text/csv;charset=utf-8',
  );
}
