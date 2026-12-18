/**
 * Core data structures for the CPU Scheduling Workbench simulation engine.
 * Completely decoupled from any UI framework so it can be tested and defended independently.
 */

export type AlgorithmId = 'fcfs' | 'sjf' | 'srtf' | 'priority' | 'rr';

/** Represents a single process in the input workload. */
export interface Process {
  /** Unique process identifier (e.g., "P1", "P2"). */
  id: string;
  /** Time unit when the process enters the ready queue (integer >= 0). */
  arrivalTime: number;
  /** Total CPU burst time required to finish execution (integer >= 1). */
  burstTime: number;
  /** Scheduling priority — convention: LOWER number = HIGHER priority (e.g., 1 > 2 > 3). */
  priority: number;
}

/** Represents a contiguous execution (or idle) interval on the Gantt chart. */
export interface GanttSegment {
  /** Executing process ID, or 'IDLE' when the CPU has no ready processes. */
  pid: string | 'IDLE';
  /** Inclusive start tick of this interval. */
  startTime: number;
  /** Exclusive end tick of this interval (startTime < endTime). */
  endTime: number;
  /** Remaining CPU burst time of the process immediately after this segment ends (0 for IDLE). */
  remainingAfter: number;
  /** Whether the segment ended due to completion, preemption, or was CPU idle time. */
  outcome: 'completed' | 'preempted' | 'idle';
}

/** Tick-by-tick snapshot of the scheduler state at time `time` (representing interval [time, time + 1)). */
export interface SimulationStep {
  /** Current clock tick. */
  time: number;
  /** Process currently executing on the CPU during [time, time + 1), or null if IDLE/finished. */
  runningPid: string | null;
  /** Ordered list of PIDs waiting in the ready queue (excludes the currently running process). */
  readyQueue: string[];
  /** Remaining CPU burst time for every process at the start of this tick. */
  remainingTimes: Record<string, number>;
  /** Process IDs that have completed at or before `time`. */
  completedPids: string[];
  /** Process IDs that have arrived at or before `time`. */
  arrivedPids: string[];
  /** Concise human-readable description of the scheduling event at this tick. */
  event: string;
}

/** Per-process performance metrics computed from a completed simulation. */
export interface ProcessMetrics {
  pid: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  /** First tick at which the process received CPU time. */
  firstStartTime: number;
  /** Tick at which the process finished its last unit of burst time (CT). */
  completionTime: number;
  /** Total time spent in the system: TAT = CT - Arrival Time. */
  turnaroundTime: number;
  /** Total time spent waiting in the ready queue: WT = TAT - Burst Time. */
  waitingTime: number;
  /** Time from arrival until first CPU execution: RT = First Start Time - Arrival Time. */
  responseTime: number;
}

/** Aggregate performance metrics across the entire workload for one algorithm. */
export interface AggregateMetrics {
  avgWaitingTime: number;
  avgTurnaroundTime: number;
  avgResponseTime: number;
  /** Percentage of total elapsed time (0..100) during which the CPU was executing a process. */
  cpuUtilization: number;
  /** Completed processes per unit of total elapsed time. */
  throughput: number;
  /** Number of times the CPU switched from executing one process to a different process. */
  totalContextSwitches: number;
  /** Total makespan (end time of the final Gantt segment). */
  totalTime: number;
  /** Sum of all IDLE intervals across the schedule. */
  totalIdleTime: number;
}

/** Configurable options for algorithms that support parameters. */
export interface AlgorithmOptions {
  /** Time quantum for Round Robin (integer >= 1). Defaults to 2. */
  timeQuantum?: number;
  /** Whether Priority Scheduling is preemptive. Defaults to false (non-preemptive). */
  priorityPreemptive?: boolean;
}

/** Complete output returned by every scheduling algorithm. */
export interface AlgorithmResult {
  algorithmId: AlgorithmId;
  algorithmName: string;
  shortName: string;
  description: string;
  gantt: GanttSegment[];
  steps: SimulationStep[];
  processMetrics: ProcessMetrics[];
  metrics: AggregateMetrics;
  options?: AlgorithmOptions;
}

/** Result of running all 5 algorithms on the same input workload. */
export interface ComparisonResult {
  results: AlgorithmResult[];
  /** Lowest (best) average metrics across all compared algorithms (for highlighting winners). */
  best: {
    avgWaitingTime: number;
    avgTurnaroundTime: number;
    avgResponseTime: number;
    cpuUtilization: number;
    totalContextSwitches: number;
  };
}
