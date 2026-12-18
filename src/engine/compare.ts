import { runFCFS } from './fcfs';
import { runPriority } from './priority';
import { runRoundRobin } from './roundRobin';
import { runSJF } from './sjf';
import { runSRTF } from './srtf';
import type {
  AlgorithmId,
  AlgorithmOptions,
  AlgorithmResult,
  ComparisonResult,
  Process,
} from './types';

/**
 * Dispatcher helper that executes a single scheduling algorithm by ID with the given options.
 */
export function runAlgorithm(
  algorithmId: AlgorithmId,
  processes: Process[],
  options: AlgorithmOptions = {},
): AlgorithmResult {
  const timeQuantum = options.timeQuantum ?? 2;
  const priorityPreemptive = options.priorityPreemptive ?? false;

  switch (algorithmId) {
    case 'fcfs':
      return runFCFS(processes);
    case 'sjf':
      return runSJF(processes);
    case 'srtf':
      return runSRTF(processes);
    case 'priority':
      return runPriority(processes, priorityPreemptive);
    case 'rr':
      return runRoundRobin(processes, timeQuantum);
  }
}

/**
 * Runs all 5 CPU scheduling algorithms (FCFS, SJF, SRTF, Priority, Round Robin)
 * on the exact same workload and computes the best (winning) metric values for comparison.
 */
export function compareAllAlgorithms(
  processes: Process[],
  options: AlgorithmOptions = {},
): ComparisonResult {
  const timeQuantum = options.timeQuantum ?? 2;
  const priorityPreemptive = options.priorityPreemptive ?? false;

  const results: AlgorithmResult[] = [
    runFCFS(processes),
    runSJF(processes),
    runSRTF(processes),
    runPriority(processes, priorityPreemptive),
    runRoundRobin(processes, timeQuantum),
  ];

  if (processes.length === 0) {
    return {
      results,
      best: {
        avgWaitingTime: 0,
        avgTurnaroundTime: 0,
        avgResponseTime: 0,
        cpuUtilization: 0,
        totalContextSwitches: 0,
      },
    };
  }

  return {
    results,
    best: {
      avgWaitingTime: Math.min(...results.map((r) => r.metrics.avgWaitingTime)),
      avgTurnaroundTime: Math.min(...results.map((r) => r.metrics.avgTurnaroundTime)),
      avgResponseTime: Math.min(...results.map((r) => r.metrics.avgResponseTime)),
      cpuUtilization: Math.max(...results.map((r) => r.metrics.cpuUtilization)),
      totalContextSwitches: Math.min(...results.map((r) => r.metrics.totalContextSwitches)),
    },
  };
}
