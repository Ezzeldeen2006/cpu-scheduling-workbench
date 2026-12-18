import type { AlgorithmResult, Process, SimulationStep } from './types';
import {
  emptyAlgorithmResult,
  finalizeAlgorithmResult,
  sanitizeProcesses,
  snapshotRemaining,
  type TickExecution,
} from './utils';

/**
 * Simulates Round Robin (RR) CPU scheduling with a configurable time quantum.
 *
 * Decision Rule:
 * - Preemptive FIFO time-slicing: each dispatched process runs for at most `timeQuantum`
 *   consecutive ticks before being preempted and placed at the tail of the ready queue.
 *
 * Queue Order & Tie-Breaking Logic (Standard Textbook Rule):
 * - Simultaneous arrivals at the same tick are enqueued in ascending Process ID order.
 * - If one or more new processes arrive at the exact same tick a running process expires its
 *   time quantum, the newly arrived process(es) are enqueued BEFORE re-enqueueing the
 *   preempted process.
 *
 * CPU Idle Handling:
 * - If the ready queue is empty and no process is running, emits IDLE ticks until the next arrival.
 */
export function runRoundRobin(
  inputProcesses: Process[],
  timeQuantum = 2,
): AlgorithmResult {
  const quantum = Math.max(1, Math.floor(Number.isFinite(timeQuantum) ? timeQuantum : 2));
  const algorithmName = `Round Robin (Q = ${quantum})`;
  const shortName = `RR (Q=${quantum})`;
  const description = `Time-sliced preemptive FIFO scheduling with time quantum Q = ${quantum}. New arrivals enqueue before quantum-expired processes.`;

  const processes = sanitizeProcesses(inputProcesses);
  if (processes.length === 0) {
    return emptyAlgorithmResult('rr', algorithmName, shortName, description, {
      timeQuantum: quantum,
    });
  }

  const remaining = new Map<string, number>(processes.map((p) => [p.id, p.burstTime]));
  const firstStartMap = new Map<string, number>();
  const completionMap = new Map<string, number>();
  const completedPids: string[] = [];
  const enqueued = new Set<string>();
  const readyQueue: string[] = [];

  const ticks: TickExecution[] = [];
  const steps: SimulationStep[] = [];

  let currentTime = 0;
  let runningPid: string | null = null;
  let quantumUsed = 0;

  while (completedPids.length < processes.length) {
    let preemptedPid: string | null = null;

    // 1. Evaluate the process that just ran during [currentTime - 1, currentTime)
    if (runningPid !== null) {
      if ((remaining.get(runningPid) ?? 0) === 0) {
        completionMap.set(runningPid, currentTime);
        completedPids.push(runningPid);
        runningPid = null;
        quantumUsed = 0;
      } else if (quantumUsed >= quantum) {
        // Time slice expired — defer re-enqueue until after newly arrived processes at `currentTime`
        preemptedPid = runningPid;
        runningPid = null;
        quantumUsed = 0;
      }
    }

    if (completedPids.length === processes.length) break;

    // 2. Enqueue newly arrived processes at `currentTime` (already sorted by AT, then PID)
    const newlyArrived: string[] = [];
    for (const p of processes) {
      if (p.arrivalTime <= currentTime && !enqueued.has(p.id)) {
        enqueued.add(p.id);
        readyQueue.push(p.id);
        newlyArrived.push(p.id);
      }
    }

    // 3. Re-enqueue quantum-expired process AFTER simultaneous new arrivals
    if (preemptedPid !== null) {
      readyQueue.push(preemptedPid);
    }

    let eventNote = '';

    // 4. Dispatch from the head of the FIFO ready queue if CPU is free
    if (runningPid === null && readyQueue.length > 0) {
      runningPid = readyQueue.shift()!;
      quantumUsed = 0;
      if (!firstStartMap.has(runningPid)) {
        firstStartMap.set(runningPid, currentTime);
      }

      if (preemptedPid && preemptedPid !== runningPid) {
        eventNote = `${preemptedPid} quantum expired -> dispatched ${runningPid}`;
      } else if (preemptedPid === runningPid) {
        eventNote = `${runningPid} quantum refreshed (sole ready process)`;
      } else {
        eventNote = `Dispatched ${runningPid} (slice ${quantum})`;
      }
    } else if (runningPid === null) {
      eventNote = 'CPU idle — waiting for next arrival';
    } else if (newlyArrived.length > 0) {
      eventNote = `${newlyArrived.join(', ')} enqueued; ${runningPid} executing (tick ${quantumUsed + 1}/${quantum})`;
    } else {
      eventNote = `${runningPid} executing (tick ${quantumUsed + 1}/${quantum})`;
    }

    const arrivedPids = processes
      .filter((p) => p.arrivalTime <= currentTime)
      .map((p) => p.id);

    // 5. Record tick snapshot before executing [currentTime, currentTime + 1)
    steps.push({
      time: currentTime,
      runningPid,
      readyQueue: [...readyQueue],
      remainingTimes: snapshotRemaining(remaining),
      completedPids: [...completedPids],
      arrivedPids,
      event: eventNote,
    });

    // 6. Execute 1 clock tick
    if (runningPid !== null) {
      const nextRem = (remaining.get(runningPid) ?? 1) - 1;
      remaining.set(runningPid, nextRem);
      quantumUsed += 1;
      ticks.push({
        time: currentTime,
        pid: runningPid,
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
    algorithmId: 'rr',
    algorithmName,
    shortName,
    description,
    originalProcesses: processes,
    ticks,
    steps,
    firstStartMap,
    completionMap,
    options: { timeQuantum: quantum },
  });
}
