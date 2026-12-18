import type { Process } from './types';

export interface PresetScenario {
  id: string;
  name: string;
  tagline: string;
  concept: string;
  recommendedQuantum: number;
  recommendedPriorityPreemptive: boolean;
  processes: Process[];
}

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'balanced',
    name: 'Balanced Workload',
    tagline: 'Standard textbook mix of arrivals, bursts & priorities',
    concept:
      'Compares general trade-offs: SJF/SRTF lower waiting time while Round Robin keeps response time fair.',
    recommendedQuantum: 2,
    recommendedPriorityPreemptive: false,
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 6, priority: 3 },
      { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 1 },
      { id: 'P3', arrivalTime: 2, burstTime: 2, priority: 4 },
      { id: 'P4', arrivalTime: 3, burstTime: 5, priority: 2 },
      { id: 'P5', arrivalTime: 4, burstTime: 3, priority: 5 },
    ],
  },
  {
    id: 'convoy',
    name: 'FCFS Convoy Effect',
    tagline: 'One massive early burst blocking several short jobs',
    concept:
      'Demonstrates the Convoy Effect in FCFS: P2, P3, and P4 wait behind P1 (burst 18), inflating waiting time drastically.',
    recommendedQuantum: 2,
    recommendedPriorityPreemptive: false,
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 18, priority: 4 },
      { id: 'P2', arrivalTime: 1, burstTime: 2, priority: 2 },
      { id: 'P3', arrivalTime: 2, burstTime: 1, priority: 1 },
      { id: 'P4', arrivalTime: 3, burstTime: 2, priority: 3 },
    ],
  },
  {
    id: 'preemption',
    name: 'Preemption Showcase',
    tagline: 'Staggered short arrivals where SRTF outperforms SJF',
    concept:
      'Classic OS preemption demo: non-preemptive SJF locks onto P1 until t=8, while SRTF preempts P1 as shorter jobs arrive.',
    recommendedQuantum: 2,
    recommendedPriorityPreemptive: true,
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 8, priority: 3 },
      { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 2 },
      { id: 'P3', arrivalTime: 2, burstTime: 2, priority: 1 },
      { id: 'P4', arrivalTime: 3, burstTime: 1, priority: 4 },
    ],
  },
  {
    id: 'starvation',
    name: 'Priority & Starvation Risk',
    tagline: 'Stream of high-priority jobs delaying a low-priority process',
    concept:
      'P1 (priority 5) arrives first, but continuous priority 1–2 arrivals repeatedly delay it under Priority scheduling.',
    recommendedQuantum: 2,
    recommendedPriorityPreemptive: true,
    processes: [
      { id: 'P1', arrivalTime: 0, burstTime: 5, priority: 5 },
      { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 1 },
      { id: 'P3', arrivalTime: 2, burstTime: 3, priority: 2 },
      { id: 'P4', arrivalTime: 4, burstTime: 3, priority: 1 },
      { id: 'P5', arrivalTime: 6, burstTime: 2, priority: 2 },
    ],
  },
  {
    id: 'idle-gap',
    name: 'Idle Gap Scenario',
    tagline: 'Spaced-out arrivals producing explicit CPU IDLE periods',
    concept:
      'Verifies IDLE Gantt blocks ([0,2], [7,10], [16,18]) and demonstrates CPU utilization below 100%.',
    recommendedQuantum: 2,
    recommendedPriorityPreemptive: false,
    processes: [
      { id: 'P1', arrivalTime: 2, burstTime: 3, priority: 2 },
      { id: 'P2', arrivalTime: 3, burstTime: 2, priority: 1 },
      { id: 'P3', arrivalTime: 10, burstTime: 4, priority: 3 },
      { id: 'P4', arrivalTime: 12, burstTime: 2, priority: 1 },
      { id: 'P5', arrivalTime: 18, burstTime: 2, priority: 2 },
    ],
  },
];

/**
 * Generates randomized Arrival Time, Burst Time, and Priority values while preserving
 * the requested process count (and existing PIDs if provided).
 */
export function generateRandomProcesses(
  count = 5,
  existingPids?: string[],
): Process[] {
  const safeCount = Math.max(1, Math.min(20, Math.floor(count)));
  const result: Process[] = [];
  let cursor = 0;

  for (let i = 0; i < safeCount; i++) {
    const gap =
      i === 0
        ? Math.random() < 0.7
          ? 0
          : Math.floor(Math.random() * 3)
        : Math.floor(Math.random() * 4);
    cursor += gap;
    const pid = existingPids?.[i]?.trim() || `P${i + 1}`;
    result.push({
      id: pid,
      arrivalTime: cursor,
      burstTime: 1 + Math.floor(Math.random() * 9),
      priority: 1 + Math.floor(Math.random() * 5),
    });
  }

  return result;
}
