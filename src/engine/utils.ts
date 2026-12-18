import type {
  AggregateMetrics,
  AlgorithmId,
  AlgorithmOptions,
  AlgorithmResult,
  GanttSegment,
  Process,
  ProcessMetrics,
  SimulationStep,
} from './types';

/**
 * Natural numeric comparison for Process IDs so that "P2" sorts before "P10".
 */
export function comparePid(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

/**
 * Standard OS tie-breaker: earlier Arrival Time first, then lower Process ID.
 */
export function compareArrivalThenPid(a: Process, b: Process): number {
  if (a.arrivalTime !== b.arrivalTime) {
    return a.arrivalTime - b.arrivalTime;
  }
  return comparePid(a.id, b.id);
}

/**
 * Sanitizes and clones the input process list without mutating caller data.
 * Filters out invalid processes and ensures integer non-negative arrival times and burst >= 1.
 */
export function sanitizeProcesses(processes: Process[]): Process[] {
  return processes
    .filter((p) => p.id.trim().length > 0 && Number.isFinite(p.burstTime) && p.burstTime >= 1)
    .map((p) => ({
      id: p.id.trim(),
      arrivalTime: Math.max(0, Math.floor(p.arrivalTime)),
      burstTime: Math.max(1, Math.floor(p.burstTime)),
      priority: Math.floor(p.priority),
    }))
    .sort(compareArrivalThenPid);
}

/**
 * Captures a plain object snapshot of the current remaining burst times.
 */
export function snapshotRemaining(remaining: Map<string, number>): Record<string, number> {
  const obj: Record<string, number> = {};
  for (const [pid, rem] of remaining.entries()) {
    obj[pid] = rem;
  }
  return obj;
}

/**
 * Raw per-tick execution record used to build contiguous Gantt segments accurately.
 */
export interface TickExecution {
  time: number;
  pid: string | 'IDLE';
  remainingAfterTick: number;
}

/**
 * Collapses consecutive ticks executed by the same process (or IDLE) into Gantt segments,
 * tagging each segment with its exact remaining burst time and outcome (completed/preempted/idle).
 */
export function buildGanttFromTicks(ticks: TickExecution[]): GanttSegment[] {
  if (ticks.length === 0) return [];

  const segments: GanttSegment[] = [];
  let current: GanttSegment = {
    pid: ticks[0].pid,
    startTime: ticks[0].time,
    endTime: ticks[0].time + 1,
    remainingAfter: ticks[0].pid === 'IDLE' ? 0 : ticks[0].remainingAfterTick,
    outcome:
      ticks[0].pid === 'IDLE'
        ? 'idle'
        : ticks[0].remainingAfterTick === 0
          ? 'completed'
          : 'preempted',
  };

  for (let i = 1; i < ticks.length; i++) {
    const tick = ticks[i];
    if (tick.pid === current.pid && tick.time === current.endTime) {
      current.endTime = tick.time + 1;
      current.remainingAfter = tick.pid === 'IDLE' ? 0 : tick.remainingAfterTick;
      current.outcome =
        tick.pid === 'IDLE'
          ? 'idle'
          : tick.remainingAfterTick === 0
            ? 'completed'
            : 'preempted';
    } else {
      segments.push(current);
      current = {
        pid: tick.pid,
        startTime: tick.time,
        endTime: tick.time + 1,
        remainingAfter: tick.pid === 'IDLE' ? 0 : tick.remainingAfterTick,
        outcome:
          tick.pid === 'IDLE'
            ? 'idle'
            : tick.remainingAfterTick === 0
              ? 'completed'
              : 'preempted',
      };
    }
  }
  segments.push(current);

  return segments;
}

/**
 * Counts CPU context switches: every transition from one running process to a different process.
 * Initial dispatch of the first process is not a context switch; consecutive segments of the same
 * PID do not incur a context switch.
 */
export function countContextSwitches(gantt: GanttSegment[]): number {
  let switches = 0;
  let lastPid: string | null = null;

  for (const seg of gantt) {
    if (seg.pid === 'IDLE') continue;
    if (lastPid !== null && seg.pid !== lastPid) {
      switches += 1;
    }
    lastPid = seg.pid;
  }

  return switches;
}

/**
 * Computes per-process metrics and aggregate metrics from completed simulation records.
 */
export function finalizeAlgorithmResult(params: {
  algorithmId: AlgorithmId;
  algorithmName: string;
  shortName: string;
  description: string;
  originalProcesses: Process[];
  ticks: TickExecution[];
  steps: SimulationStep[];
  firstStartMap: Map<string, number>;
  completionMap: Map<string, number>;
  options?: AlgorithmOptions;
}): AlgorithmResult {
  const {
    algorithmId,
    algorithmName,
    shortName,
    description,
    originalProcesses,
    ticks,
    steps,
    firstStartMap,
    completionMap,
    options,
  } = params;

  const gantt = buildGanttFromTicks(ticks);

  // Order metrics by PID naturally for clean presentation in tables
  const sortedForTable = [...originalProcesses].sort((a, b) => comparePid(a.id, b.id));

  const processMetrics: ProcessMetrics[] = sortedForTable.map((p) => {
    const firstStartTime = firstStartMap.get(p.id) ?? p.arrivalTime;
    const completionTime = completionMap.get(p.id) ?? p.arrivalTime;
    const turnaroundTime = completionTime - p.arrivalTime;
    const waitingTime = turnaroundTime - p.burstTime;
    const responseTime = firstStartTime - p.arrivalTime;

    return {
      pid: p.id,
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      firstStartTime,
      completionTime,
      turnaroundTime,
      waitingTime,
      responseTime,
    };
  });

  const count = processMetrics.length;
  const totalTime = gantt.length > 0 ? gantt[gantt.length - 1].endTime : 0;
  const totalIdleTime = gantt
    .filter((seg) => seg.pid === 'IDLE')
    .reduce((acc, seg) => acc + (seg.endTime - seg.startTime), 0);
  const totalBusyTime = totalTime - totalIdleTime;

  const sumWT = processMetrics.reduce((acc, m) => acc + m.waitingTime, 0);
  const sumTAT = processMetrics.reduce((acc, m) => acc + m.turnaroundTime, 0);
  const sumRT = processMetrics.reduce((acc, m) => acc + m.responseTime, 0);

  const metrics: AggregateMetrics = {
    avgWaitingTime: count > 0 ? sumWT / count : 0,
    avgTurnaroundTime: count > 0 ? sumTAT / count : 0,
    avgResponseTime: count > 0 ? sumRT / count : 0,
    cpuUtilization: totalTime > 0 ? (totalBusyTime / totalTime) * 100 : 0,
    throughput: totalTime > 0 ? count / totalTime : 0,
    totalContextSwitches: countContextSwitches(gantt),
    totalTime,
    totalIdleTime,
  };

  return {
    algorithmId,
    algorithmName,
    shortName,
    description,
    gantt,
    steps,
    processMetrics,
    metrics,
    options,
  };
}

/**
 * Helper to return an empty AlgorithmResult when no valid processes are provided.
 */
export function emptyAlgorithmResult(
  algorithmId: AlgorithmId,
  algorithmName: string,
  shortName: string,
  description: string,
  options?: AlgorithmOptions,
): AlgorithmResult {
  return {
    algorithmId,
    algorithmName,
    shortName,
    description,
    gantt: [],
    steps: [],
    processMetrics: [],
    metrics: {
      avgWaitingTime: 0,
      avgTurnaroundTime: 0,
      avgResponseTime: 0,
      cpuUtilization: 0,
      throughput: 0,
      totalContextSwitches: 0,
      totalTime: 0,
      totalIdleTime: 0,
    },
    options,
  };
}
