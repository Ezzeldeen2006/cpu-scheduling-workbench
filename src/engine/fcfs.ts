import type { AlgorithmResult, Process, SimulationStep } from './types';
import {
  compareArrivalThenPid,
  emptyAlgorithmResult,
  finalizeAlgorithmResult,
  sanitizeProcesses,
  snapshotRemaining,
  type TickExecution,
} from './utils';

const ALGORITHM_NAME = 'First-Come, First-Served (FCFS)';
const SHORT_NAME = 'FCFS';
const DESCRIPTION =
  'Non-preemptive FIFO scheduling: executes processes strictly in order of arrival.';

/**
 * Simulates First-Come, First-Served (FCFS) CPU scheduling.
 *
 * Decision Rule:
 * - Non-preemptive: once a process starts running, it holds the CPU until its burst finishes.
 * - Always selects the arrived, unfinished process with the earliest Arrival Time.
 *
 * Tie-Breaking Logic:
 * - If two processes have the same Arrival Time, break ties by Process ID (natural ascending order).
 *
 * CPU Idle Handling:
 * - If no process has arrived at the current clock tick, emits IDLE ticks until the next arrival.
 */
export function runFCFS(inputProcesses: Process[]): AlgorithmResult {
  const processes = sanitizeProcesses(inputProcesses);
  if (processes.length === 0) {
    return emptyAlgorithmResult('fcfs', ALGORITHM_NAME, SHORT_NAME, DESCRIPTION);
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
    // Check if the currently running process finished at the end of the previous tick
    if (runningProcess && remaining.get(runningProcess.id) === 0) {
      completionMap.set(runningProcess.id, currentTime);
      completedPids.push(runningProcess.id);
      runningProcess = null;
    }

    if (completedPids.length === processes.length) break;

    const arrived = processes.filter((p) => p.arrivalTime <= currentTime);
    const newlyArrived = processes.filter((p) => p.arrivalTime === currentTime);

    // Ready candidates: arrived, not yet finished, and not currently executing
    const readyCandidates = arrived
      .filter((p) => (remaining.get(p.id) ?? 0) > 0 && p.id !== runningProcess?.id)
      .sort(compareArrivalThenPid);

    let eventNote = '';

    // Non-preemptive: only select a new process when the CPU is free
    if (!runningProcess && readyCandidates.length > 0) {
      runningProcess = readyCandidates.shift()!;
      if (!firstStartMap.has(runningProcess.id)) {
        firstStartMap.set(runningProcess.id, currentTime);
      }
      eventNote = `Dispatched ${runningProcess.id} (AT=${runningProcess.arrivalTime})`;
    } else if (!runningProcess) {
      eventNote = 'CPU idle — waiting for next arrival';
    } else if (newlyArrived.length > 0) {
      eventNote = `${newlyArrived.map((p) => p.id).join(', ')} arrived; ${runningProcess.id} continues`;
    } else {
      eventNote = `${runningProcess.id} executing`;
    }

    // Record tick-by-tick snapshot BEFORE executing [currentTime, currentTime + 1)
    steps.push({
      time: currentTime,
      runningPid: runningProcess ? runningProcess.id : null,
      readyQueue: readyCandidates.map((p) => p.id),
      remainingTimes: snapshotRemaining(remaining),
      completedPids: [...completedPids],
      arrivedPids: arrived.map((p) => p.id),
      event: eventNote,
    });

    // Execute 1 clock tick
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

  // Final completion snapshot at t = totalTime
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
    algorithmId: 'fcfs',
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
