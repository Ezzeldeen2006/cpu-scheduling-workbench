import type { AlgorithmResult, Process, SimulationStep } from './types';
import {
  compareArrivalThenPid,
  emptyAlgorithmResult,
  finalizeAlgorithmResult,
  sanitizeProcesses,
  snapshotRemaining,
  type TickExecution,
} from './utils';

const ALGORITHM_NAME = 'Shortest Job First (SJF)';
const SHORT_NAME = 'SJF';
const DESCRIPTION =
  'Non-preemptive scheduling that always picks the ready process with the smallest total CPU burst.';

/**
 * Compares two ready processes for SJF:
 * 1. Smallest total Burst Time first.
 * 2. Tie-breaker: earlier Arrival Time, then lower Process ID.
 */
function compareSJF(a: Process, b: Process): number {
  if (a.burstTime !== b.burstTime) {
    return a.burstTime - b.burstTime;
  }
  return compareArrivalThenPid(a, b);
}

/**
 * Simulates Shortest Job First (SJF) non-preemptive CPU scheduling.
 *
 * Decision Rule:
 * - Non-preemptive: once selected, a process runs to completion without interruption.
 * - Whenever the CPU becomes free, selects the arrived process with the shortest Burst Time.
 *
 * Tie-Breaking Logic:
 * - Equal Burst Time -> earlier Arrival Time -> lower Process ID (natural ascending order).
 *
 * CPU Idle Handling:
 * - If no process is ready at the current tick, emits IDLE ticks until the next arrival.
 */
export function runSJF(inputProcesses: Process[]): AlgorithmResult {
  const processes = sanitizeProcesses(inputProcesses);
  if (processes.length === 0) {
    return emptyAlgorithmResult('sjf', ALGORITHM_NAME, SHORT_NAME, DESCRIPTION);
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
    const newlyArrived = processes.filter((p) => p.arrivalTime === currentTime);

    const readyCandidates = arrived
      .filter((p) => (remaining.get(p.id) ?? 0) > 0 && p.id !== runningProcess?.id)
      .sort(compareSJF);

    let eventNote = '';

    // Non-preemptive: only pick shortest job when CPU is idle/free
    if (!runningProcess && readyCandidates.length > 0) {
      runningProcess = readyCandidates.shift()!;
      if (!firstStartMap.has(runningProcess.id)) {
        firstStartMap.set(runningProcess.id, currentTime);
      }
      eventNote = `Selected ${runningProcess.id} (shortest burst = ${runningProcess.burstTime})`;
    } else if (!runningProcess) {
      eventNote = 'CPU idle — waiting for next arrival';
    } else if (newlyArrived.length > 0) {
      eventNote = `${newlyArrived.map((p) => p.id).join(', ')} arrived; ${runningProcess.id} continues (non-preemptive)`;
    } else {
      eventNote = `${runningProcess.id} executing`;
    }

    steps.push({
      time: currentTime,
      runningPid: runningProcess ? runningProcess.id : null,
      readyQueue: readyCandidates.map((p) => p.id),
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
    algorithmId: 'sjf',
    algorithmName: ALGORITHM_NAME,
    shortName: SHORT_NAME,
    description: DESCRIPTION,
    originalProcesses: processes,
    ticks,
    steps,
    firstStartMap,
    completionMap,
  });
}
