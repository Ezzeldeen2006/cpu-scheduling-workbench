import { describe, expect, it } from 'vitest';
import {
  compareAllAlgorithms,
  generateRandomProcesses,
  PRESET_SCENARIOS,
  runFCFS,
  runPriority,
  runRoundRobin,
  runSJF,
  runSRTF,
  type Process,
} from '../index';

describe('CPU Scheduling Engine — Textbook Verification', () => {
  describe('FCFS (First-Come, First-Served)', () => {
    it('executes in arrival order and breaks arrival ties by natural PID order', () => {
      const workload: Process[] = [
        { id: 'P2', arrivalTime: 0, burstTime: 3, priority: 2 },
        { id: 'P1', arrivalTime: 0, burstTime: 4, priority: 1 },
        { id: 'P3', arrivalTime: 2, burstTime: 2, priority: 3 },
      ];

      const res = runFCFS(workload);

      expect(res.gantt).toEqual([
        { pid: 'P1', startTime: 0, endTime: 4, remainingAfter: 0, outcome: 'completed' },
        { pid: 'P2', startTime: 4, endTime: 7, remainingAfter: 0, outcome: 'completed' },
        { pid: 'P3', startTime: 7, endTime: 9, remainingAfter: 0, outcome: 'completed' },
      ]);

      expect(res.processMetrics).toEqual([
        {
          pid: 'P1',
          arrivalTime: 0,
          burstTime: 4,
          priority: 1,
          firstStartTime: 0,
          completionTime: 4,
          turnaroundTime: 4,
          waitingTime: 0,
          responseTime: 0,
        },
        {
          pid: 'P2',
          arrivalTime: 0,
          burstTime: 3,
          priority: 2,
          firstStartTime: 4,
          completionTime: 7,
          turnaroundTime: 7,
          waitingTime: 4,
          responseTime: 4,
        },
        {
          pid: 'P3',
          arrivalTime: 2,
          burstTime: 2,
          priority: 3,
          firstStartTime: 7,
          completionTime: 9,
          turnaroundTime: 7,
          waitingTime: 5,
          responseTime: 5,
        },
      ]);

      expect(res.metrics.avgWaitingTime).toBeCloseTo(3.0, 5);
      expect(res.metrics.avgTurnaroundTime).toBeCloseTo(6.0, 5);
      expect(res.metrics.avgResponseTime).toBeCloseTo(3.0, 5);
      expect(res.metrics.cpuUtilization).toBeCloseTo(100, 5);
      expect(res.metrics.throughput).toBeCloseTo(3 / 9, 5);
      expect(res.metrics.totalContextSwitches).toBe(2);
      expect(res.steps.length).toBe(10); // ticks 0..9 inclusive
    });
  });

  describe('SJF (Non-Preemptive Shortest Job First)', () => {
    it('selects shortest burst among arrived jobs without preempting a running job', () => {
      const workload: Process[] = [
        { id: 'P1', arrivalTime: 0, burstTime: 8, priority: 3 },
        { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 2 },
        { id: 'P3', arrivalTime: 2, burstTime: 2, priority: 1 },
        { id: 'P4', arrivalTime: 3, burstTime: 1, priority: 4 },
      ];

      const res = runSJF(workload);

      expect(res.gantt.map((s) => [s.pid, s.startTime, s.endTime])).toEqual([
        ['P1', 0, 8],
        ['P4', 8, 9],
        ['P3', 9, 11],
        ['P2', 11, 15],
      ]);

      expect(res.metrics.avgWaitingTime).toBeCloseTo(5.5, 5);
      expect(res.metrics.avgTurnaroundTime).toBeCloseTo(9.25, 5);
      expect(res.metrics.avgResponseTime).toBeCloseTo(5.5, 5);
      expect(res.metrics.totalContextSwitches).toBe(3);
    });
  });

  describe('SRTF (Preemptive Shortest Remaining Time First)', () => {
    it('preempts when a strictly shorter job arrives and preserves running job on remaining-time ties', () => {
      const workload: Process[] = [
        { id: 'P1', arrivalTime: 0, burstTime: 8, priority: 3 },
        { id: 'P2', arrivalTime: 1, burstTime: 4, priority: 2 },
        { id: 'P3', arrivalTime: 2, burstTime: 2, priority: 1 },
        { id: 'P4', arrivalTime: 3, burstTime: 1, priority: 4 },
      ];

      const res = runSRTF(workload);

      expect(res.gantt).toEqual([
        { pid: 'P1', startTime: 0, endTime: 1, remainingAfter: 7, outcome: 'preempted' },
        { pid: 'P2', startTime: 1, endTime: 2, remainingAfter: 3, outcome: 'preempted' },
        { pid: 'P3', startTime: 2, endTime: 4, remainingAfter: 0, outcome: 'completed' },
        { pid: 'P4', startTime: 4, endTime: 5, remainingAfter: 0, outcome: 'completed' },
        { pid: 'P2', startTime: 5, endTime: 8, remainingAfter: 0, outcome: 'completed' },
        { pid: 'P1', startTime: 8, endTime: 15, remainingAfter: 0, outcome: 'completed' },
      ]);

      expect(res.metrics.avgWaitingTime).toBeCloseTo(2.75, 5);
      expect(res.metrics.avgTurnaroundTime).toBeCloseTo(6.5, 5);
      expect(res.metrics.avgResponseTime).toBeCloseTo(0.25, 5);
      expect(res.metrics.totalContextSwitches).toBe(5);

      // Verify tick-by-tick snapshot at t=3: P3 continues running while P4, P2, P1 wait in SRTF order
      expect(res.steps[3].runningPid).toBe('P3');
      expect(res.steps[3].readyQueue).toEqual(['P4', 'P2', 'P1']);
    });
  });

  describe('Priority Scheduling (Lower number = Higher priority)', () => {
    const workload: Process[] = [
      { id: 'P1', arrivalTime: 0, burstTime: 4, priority: 3 },
      { id: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
      { id: 'P3', arrivalTime: 2, burstTime: 2, priority: 2 },
    ];

    it('runs Non-Preemptive Priority accurately', () => {
      const res = runPriority(workload, false);

      expect(res.gantt.map((s) => [s.pid, s.startTime, s.endTime])).toEqual([
        ['P1', 0, 4],
        ['P2', 4, 7],
        ['P3', 7, 9],
      ]);
      expect(res.metrics.avgWaitingTime).toBeCloseTo(8 / 3, 5);
      expect(res.metrics.avgTurnaroundTime).toBeCloseTo(17 / 3, 5);
      expect(res.metrics.avgResponseTime).toBeCloseTo(8 / 3, 5);
    });

    it('runs Preemptive Priority accurately when higher-priority jobs arrive', () => {
      const res = runPriority(workload, true);

      expect(res.gantt).toEqual([
        { pid: 'P1', startTime: 0, endTime: 1, remainingAfter: 3, outcome: 'preempted' },
        { pid: 'P2', startTime: 1, endTime: 4, remainingAfter: 0, outcome: 'completed' },
        { pid: 'P3', startTime: 4, endTime: 6, remainingAfter: 0, outcome: 'completed' },
        { pid: 'P1', startTime: 6, endTime: 9, remainingAfter: 0, outcome: 'completed' },
      ]);
      expect(res.metrics.avgWaitingTime).toBeCloseTo(7 / 3, 5);
      expect(res.metrics.avgTurnaroundTime).toBeCloseTo(16 / 3, 5);
      expect(res.metrics.avgResponseTime).toBeCloseTo(2 / 3, 5);
      expect(res.metrics.totalContextSwitches).toBe(3);
    });
  });

  describe('Round Robin (RR)', () => {
    it('enqueues simultaneous arrivals BEFORE re-enqueueing the quantum-expired process', () => {
      const workload: Process[] = [
        { id: 'P1', arrivalTime: 0, burstTime: 4, priority: 1 },
        { id: 'P2', arrivalTime: 1, burstTime: 3, priority: 2 },
        { id: 'P3', arrivalTime: 2, burstTime: 1, priority: 3 },
      ];

      const res = runRoundRobin(workload, 2);

      // At t=2, P3 arrives at the same tick P1 finishes its quantum -> queue becomes [P2, P3, P1]
      expect(res.gantt).toEqual([
        { pid: 'P1', startTime: 0, endTime: 2, remainingAfter: 2, outcome: 'preempted' },
        { pid: 'P2', startTime: 2, endTime: 4, remainingAfter: 1, outcome: 'preempted' },
        { pid: 'P3', startTime: 4, endTime: 5, remainingAfter: 0, outcome: 'completed' },
        { pid: 'P1', startTime: 5, endTime: 7, remainingAfter: 0, outcome: 'completed' },
        { pid: 'P2', startTime: 7, endTime: 8, remainingAfter: 0, outcome: 'completed' },
      ]);

      expect(res.steps[2].runningPid).toBe('P2');
      expect(res.steps[2].readyQueue).toEqual(['P3', 'P1']);

      expect(res.metrics.avgWaitingTime).toBeCloseTo(3.0, 5);
      expect(res.metrics.avgTurnaroundTime).toBeCloseTo(17 / 3, 5);
      expect(res.metrics.avgResponseTime).toBeCloseTo(1.0, 5);
      expect(res.metrics.totalContextSwitches).toBe(4);
    });

    it('converges toward FCFS when quantum >= maximum burst time', () => {
      const workload = PRESET_SCENARIOS[0].processes;
      const fcfs = runFCFS(workload);
      const rrLargeQ = runRoundRobin(workload, 10);

      expect(rrLargeQ.gantt).toEqual(fcfs.gantt);
      expect(rrLargeQ.metrics.avgWaitingTime).toBeCloseTo(fcfs.metrics.avgWaitingTime, 5);
    });
  });

  describe('CPU Idle Gaps & Edge Cases', () => {
    it('emits explicit IDLE segments and computes CPU utilization < 100% across all 5 algorithms', () => {
      const idleWorkload: Process[] = [
        { id: 'P1', arrivalTime: 2, burstTime: 2, priority: 2 },
        { id: 'P2', arrivalTime: 7, burstTime: 3, priority: 1 },
      ];

      const comparison = compareAllAlgorithms(idleWorkload, {
        timeQuantum: 2,
        priorityPreemptive: true,
      });

      expect(comparison.results).toHaveLength(5);

      for (const res of comparison.results) {
        expect(res.gantt).toEqual([
          { pid: 'IDLE', startTime: 0, endTime: 2, remainingAfter: 0, outcome: 'idle' },
          { pid: 'P1', startTime: 2, endTime: 4, remainingAfter: 0, outcome: 'completed' },
          { pid: 'IDLE', startTime: 4, endTime: 7, remainingAfter: 0, outcome: 'idle' },
          { pid: 'P2', startTime: 7, endTime: 10, remainingAfter: 0, outcome: 'completed' },
        ]);
        expect(res.metrics.totalTime).toBe(10);
        expect(res.metrics.totalIdleTime).toBe(5);
        expect(res.metrics.cpuUtilization).toBeCloseTo(50, 5);
        expect(res.metrics.throughput).toBeCloseTo(0.2, 5);
        expect(res.metrics.avgWaitingTime).toBe(0);
        expect(res.metrics.avgResponseTime).toBe(0);
      }
    });

    it('handles empty workload gracefully without throwing', () => {
      const comparison = compareAllAlgorithms([]);
      expect(comparison.results).toHaveLength(5);
      for (const res of comparison.results) {
        expect(res.gantt).toEqual([]);
        expect(res.processMetrics).toEqual([]);
        expect(res.metrics.cpuUtilization).toBe(0);
      }
    });

    it('validates mathematical identities (TAT = CT - AT, WT = TAT - BT, RT = Start - AT) on all presets', () => {
      for (const preset of PRESET_SCENARIOS) {
        const cmp = compareAllAlgorithms(preset.processes, {
          timeQuantum: preset.recommendedQuantum,
          priorityPreemptive: preset.recommendedPriorityPreemptive,
        });
        for (const res of cmp.results) {
          for (const pm of res.processMetrics) {
            expect(pm.turnaroundTime).toBe(pm.completionTime - pm.arrivalTime);
            expect(pm.waitingTime).toBe(pm.turnaroundTime - pm.burstTime);
            expect(pm.responseTime).toBe(pm.firstStartTime - pm.arrivalTime);
            expect(pm.waitingTime).toBeGreaterThanOrEqual(0);
            expect(pm.responseTime).toBeGreaterThanOrEqual(0);
          }
        }
      }
    });

    it('preserves exact process count and PIDs when randomizing workloads', () => {
      const customPids = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10'];
      const randomized = generateRandomProcesses(customPids.length, customPids);

      expect(randomized).toHaveLength(10);
      expect(randomized.map((p) => p.id)).toEqual(customPids);
      for (const p of randomized) {
        expect(p.arrivalTime).toBeGreaterThanOrEqual(0);
        expect(p.burstTime).toBeGreaterThanOrEqual(1);
        expect(p.priority).toBeGreaterThanOrEqual(1);
      }

      const single = generateRandomProcesses(1, ['TaskA']);
      expect(single).toHaveLength(1);
      expect(single[0].id).toBe('TaskA');
    });
  });
});
