import type { AlgorithmResult, Process, SimulationStep } from './types';
import {
  compareArrivalThenPid,
  emptyAlgorithmResult,
  finalizeAlgorithmResult,
  sanitizeProcesses,
  snapshotRemaining,
  type TickExecution,
} from './utils';

const ALGORITHM_NAME = 'Shortest Remaining Time First (SRTF)';
const SHORT_NAME = 'SRTF';
const DESCRIPTION =
  'Preemptive SJF: at every tick, executes the arrived process with the smallest remaining burst time.';

/**
 * Simulates Shortest Remaining Time First (SRTF — Preemptive SJF) CPU scheduling.
 *
 * Decision Rule:
 * - Preemptive: evaluated at every clock tick.
 * - Selects the arrived, unfinished process with the smallest Remaining Burst Time.
 * - If a newly arrived process has a strictly shorter remaining time than the running process,
 *   the running process is preempted immediately.
 *
 * Tie-Breaking Logic:
 * - Equal Remaining Time -> earlier Arrival Time -> lower Process ID (natural ascending order).
 *   This guarantees an already-running earlier process is never needlessly preempted on a tie.
 *
 * CPU Idle Handling:
 * - If no arrived process has remaining burst > 0, emits IDLE ticks until the next arrival.
 */
export function runSRTF(inputProcesses: Process[]): AlgorithmResult {
  const processes = sanitizeProcesses(inputProcesses);
  if (processes.length === 0) {
    return emptyAlgorithmResult('srtf', ALGORITHM_NAME, SHORT_NAME, DESCRIPTION);
  }

  const remaining = new Map<string, number>(processes.map((p) => [p.id, p.burstTime]));
  const firstStartMap = new Map<string, number>();
  const completionMap = new Map<string, number>();
  const completedPids: string[] = [];

  const ticks: TickExecution[] = [];
  const steps: SimulationStep[] = [];

  let currentTime = 0;
  let prevRunningPid: string | null = null;

  const compareSRTF = (a: Process, b: Process): number => {
    const remA = remaining.get(a.id) ?? 0;
    const remB = remaining.get(b.id) ?? 0;
    if (remA !== remB) {
      return remA - remB;
    }
    return compareArrivalThenPid(a, b);
  };

  while (completedPids.length < processes.length) {
    // Check if the process that ran during [currentTime - 1, currentTime) just completed
    if (prevRunningPid && remaining.get(prevRunningPid) === 0) {
      completionMap.set(prevRunningPid, currentTime);
      completedPids.push(prevRunningPid);
      prevRunningPid = null;
    }

    if (completedPids.length === processes.length) break;

    const arrived = processes.filter((p) => p.arrivalTime <= currentTime);
    const available = arrived.filter((p) => (remaining.get(p.id) ?? 0) > 0).sort(compareSRTF);

    let runningProcess: Process | null = null;
    let readyQueue: string[] = [];
    let eventNote = '';

    if (available.length > 0) {
      runningProcess = available[0];
      readyQueue = available.slice(1).map((p) => p.id);

      if (!firstStartMap.has(runningProcess.id)) {
        firstStartMap.set(runningProcess.id, currentTime);
      }

      if (prevRunningPid && prevRunningPid !== runningProcess.id) {
        eventNote = `${runningProcess.id} (rem=${remaining.get(runningProcess.id)}) preempted ${prevRunningPid} (rem=${remaining.get(prevRunningPid)})`;
      } else if (!prevRunningPid) {
        eventNote = `Dispatched ${runningProcess.id} (rem=${remaining.get(runningProcess.id)})`;
      } else {
        eventNote = `${runningProcess.id} executing (rem=${remaining.get(runningProcess.id)})`;
      }
    } else {
      eventNote = 'CPU idle — waiting for next arrival';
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
      prevRunningPid = runningProcess.id;
    } else {
      ticks.push({
        time: currentTime,
        pid: 'IDLE',
        remainingAfterTick: 0,
      });
      prevRunningPid = null;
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
    algorithmId: 'srtf',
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
