import type { AlgorithmResult, Process, SimulationStep } from './types';
import {
  compareArrivalThenPid,
  emptyAlgorithmResult,
  finalizeAlgorithmResult,
  sanitizeProcesses,
  snapshotRemaining,
  type TickExecution,
} from './utils';

/**
 * Compares two ready processes by Priority:
 * 1. Lower priority number = Higher priority (e.g., Priority 1 beats Priority 2).
 * 2. Tie-breaker: earlier Arrival Time, then lower Process ID.
 */
function comparePriority(a: Process, b: Process): number {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }
  return compareArrivalThenPid(a, b);
}

/**
 * Simulates Priority CPU Scheduling (supports both Non-Preemptive and Preemptive modes).
 *
 * Priority Convention:
 * - Lower numeric value = Higher priority (e.g., 1 is highest, 5 is lower).
 *
 * Decision Rule:
 * - Non-Preemptive (`preemptive = false`): Once dispatched, the running process finishes its burst;
 *   when the CPU becomes free, the ready process with the lowest priority number is chosen.
 * - Preemptive (`preemptive = true`): Evaluated at every tick; if an arrived process has a strictly
 *   higher priority (smaller number) than the running process, it preempts the CPU immediately.
 *
 * Tie-Breaking Logic:
 * - Equal Priority -> earlier Arrival Time -> lower Process ID (natural ascending order).
 *
 * CPU Idle Handling:
 * - If no process is ready at the current tick, emits IDLE ticks until the next arrival.
 */
export function runPriority(
  inputProcesses: Process[],
  preemptive = false,
): AlgorithmResult {
  const algorithmName = preemptive
    ? 'Priority Scheduling (Preemptive)'
    : 'Priority Scheduling (Non-Preemptive)';
  const shortName = preemptive ? 'Priority (P)' : 'Priority (NP)';
  const description = preemptive
    ? 'Preemptive priority scheduling (Lower number = Higher priority): higher-priority arrivals preempt immediately.'
    : 'Non-preemptive priority scheduling (Lower number = Higher priority): picks highest-priority ready job when CPU is free.';

  const processes = sanitizeProcesses(inputProcesses);
  if (processes.length === 0) {
    return emptyAlgorithmResult('priority', algorithmName, shortName, description, {
      priorityPreemptive: preemptive,
    });
  }

  const remaining = new Map<string, number>(processes.map((p) => [p.id, p.burstTime]));
  const firstStartMap = new Map<string, number>();
  const completionMap = new Map<string, number>();
  const completedPids: string[] = [];

  const ticks: TickExecution[] = [];
  const steps: SimulationStep[] = [];

  let currentTime = 0;
  let runningProcess: Process | null = null;

  while (completedPids.length < processes.length) {
    if (runningProcess && remaining.get(runningProcess.id) === 0) {
      completionMap.set(runningProcess.id, currentTime);
      completedPids.push(runningProcess.id);
      runningProcess = null;
    }

    if (completedPids.length === processes.length) break;

    const arrived = processes.filter((p) => p.arrivalTime <= currentTime);
    const available = arrived
      .filter((p) => (remaining.get(p.id) ?? 0) > 0)
      .sort(comparePriority);

    let readyQueue: string[] = [];
    let eventNote = '';

    if (preemptive) {
      const prevRunning: Process | null = runningProcess;
      if (available.length > 0) {
        runningProcess = available[0];
        readyQueue = available.slice(1).map((p) => p.id);

        if (!firstStartMap.has(runningProcess.id)) {
          firstStartMap.set(runningProcess.id, currentTime);
        }

        if (prevRunning && prevRunning.id !== runningProcess.id) {
          eventNote = `${runningProcess.id} (prio=${runningProcess.priority}) preempted ${prevRunning.id} (prio=${prevRunning.priority})`;
        } else if (!prevRunning) {
          eventNote = `Dispatched ${runningProcess.id} (prio=${runningProcess.priority})`;
        } else {
          eventNote = `${runningProcess.id} executing (prio=${runningProcess.priority})`;
        }
      } else {
        runningProcess = null;
        eventNote = 'CPU idle — waiting for next arrival';
      }
    } else {
      // Non-preemptive: only pick a new process when CPU is free
      const readyCandidates = available.filter((p) => p.id !== runningProcess?.id);
      if (!runningProcess && readyCandidates.length > 0) {
        runningProcess = readyCandidates.shift()!;
        if (!firstStartMap.has(runningProcess.id)) {
          firstStartMap.set(runningProcess.id, currentTime);
        }
        eventNote = `Selected ${runningProcess.id} (highest priority = ${runningProcess.priority})`;
      } else if (!runningProcess) {
        eventNote = 'CPU idle — waiting for next arrival';
      } else {
        eventNote = `${runningProcess.id} executing (prio=${runningProcess.priority})`;
      }
      readyQueue = readyCandidates.map((p) => p.id);
    }

    steps.push({
      time: currentTime,
      runningPid: runningProcess ? runningProcess.id : null,
      readyQueue,
      remainingTimes: snapshotRemaining(remaining),
      completedPids: [...completedPids],
      arrivedPids: arrived.map((p) => p.id),
      event: eventNote,
    });

    if (runningProcess) {
      const nextRem = (remaining.get(runningProcess.id) ?? 1) - 1;
      remaining.set(runningProcess.id, nextRem);
      ticks.push({
        time: currentTime,
        pid: runningProcess.id,
        remainingAfterTick: nextRem,
      });
    } else {
      ticks.push({
        time: currentTime,
        pid: 'IDLE',
        remainingAfterTick: 0,
      });
    }

    currentTime += 1;
  }

  steps.push({
    time: currentTime,
    runningPid: null,
    readyQueue: [],
    remainingTimes: snapshotRemaining(remaining),
    completedPids: [...completedPids],
    arrivedPids: processes.map((p) => p.id),
    event: 'All processes completed',
  });

  return finalizeAlgorithmResult({
    algorithmId: 'priority',
    algorithmName,
    shortName,
    description,
    originalProcesses: processes,
    ticks,
    steps,
    firstStartMap,
    completionMap,
    options: { priorityPreemptive: preemptive },
  });
}
