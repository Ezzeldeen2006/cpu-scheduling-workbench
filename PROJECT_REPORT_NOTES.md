# CPU Scheduling Workbench — Project Report Notes

## 1. Project Overview
**CPU Scheduling Workbench** is an interactive Operating Systems simulator built for the Pre-Final Assessment (Project #1). It implements and compares five classical CPU scheduling algorithms—**FCFS**, **SJF**, **SRTF**, **Priority Scheduling** (Non-Preemptive & Preemptive), and **Round Robin**—on identical process workloads, visualizing execution via an animated Gantt chart, a live Ready Queue & CPU state inspector, per-process formula breakdowns, and a side-by-side 5-algorithm comparison suite.

---

## 2. Technology Stack & Architecture

### Language, Framework & Libraries
- **Language:** TypeScript 5.8 (strict mode)
- **UI Framework:** React 19 + Vite 6
- **Styling:** Tailwind CSS 4 (dark engineering workbench theme)
- **Icons:** Lucide React
- **Data Visualization:** Recharts (grouped bar comparison charts)
- **Testing:** Vitest 3 (unit tests verifying exact hand-calculated schedules)

### Modular Separation (Engine vs. UI)
To keep the codebase clean and straightforward to walk through line-by-line during an oral defense, the OS scheduling logic is **completely isolated** from React inside `src/engine/`:

| File | Responsibility |
| --- | --- |
| `src/engine/types.ts` | Core TypeScript interfaces (`Process`, `GanttSegment`, `SimulationStep`, `ProcessMetrics`, `AggregateMetrics`, `AlgorithmResult`). |
| `src/engine/utils.ts` | Shared pure helpers: natural PID tie-breaking, Gantt segment consolidation from tick traces, context switch counting, and metric computation. |
| `src/engine/fcfs.ts` | First-Come, First-Served (non-preemptive). |
| `src/engine/sjf.ts` | Shortest Job First (non-preemptive). |
| `src/engine/srtf.ts` | Shortest Remaining Time First (preemptive SJF). |
| `src/engine/priority.ts` | Priority Scheduling (configurable Non-Preemptive / Preemptive; lower number = higher priority). |
| `src/engine/roundRobin.ts` | Round Robin with configurable Time Quantum `Q >= 1`. |
| `src/engine/compare.ts` | Runs all 5 algorithms on the same input workload and identifies best-performing metrics. |
| `src/engine/presets.ts` | Five textbook preset workloads plus a random workload generator. |
| `src/engine/__tests__/scheduling.test.ts` | Automated Vitest suite validating all 5 algorithms, idle gaps, tie-breaking, preemption, and RR wrap-around rules. |

---

## 3. Algorithms, Scheduling Rules & Metric Formulas

### Strict Simulation Conventions
1. **CPU Idle Time:** Simulation starts at `t = 0`. Whenever no process is ready at the current clock tick, an explicit `IDLE` segment is emitted until the next process arrives.
2. **Deterministic Tie-Breaking:** Ties in primary scheduling criteria are always broken by **Arrival Time (earliest first)**, then by **Process ID (natural ascending order, e.g., `P2` before `P10`)**.
3. **Priority Convention:** **Lower numeric value = Higher priority** (e.g., Priority `1` preempts/outranks Priority `3`).
4. **Round Robin Queue Rule:** If a new process arrives at the exact same tick a running process expires its time quantum, the newly arrived process(es) are enqueued **before** re-enqueueing the preempted process.
5. **Context Switches:** Counted whenever the CPU transitions from executing one process to a different process (initial dispatch of the first process is not a context switch).

### Algorithm Summaries
1. **FCFS (First-Come, First-Served — Non-Preemptive):** Processes execute strictly in arrival order. Simple and starvation-free, but vulnerable to the **Convoy Effect** when a long CPU-bound job arrives before short jobs.
2. **SJF (Shortest Job First — Non-Preemptive):** Whenever the CPU is free, selects the arrived process with the smallest total burst time. Optimal for minimizing average waiting time among non-preemptive policies, though it cannot interrupt an already-running long job.
3. **SRTF (Shortest Remaining Time First — Preemptive SJF):** Re-evaluates at every tick and switches to any newly arrived process with a strictly smaller remaining burst time. Provably minimizes average waiting time across all scheduling policies, at the cost of extra context switches and potential starvation of long jobs.
4. **Priority Scheduling (Non-Preemptive & Preemptive):** Dispatches the ready process with the highest priority (lowest numeric value). Useful for distinguishing critical system tasks from background jobs, but risks **starvation** of low-priority jobs unless combined with aging.
5. **Round Robin (Preemptive, Time Quantum `Q`):** Gives every ready process a fair time slice of at most `Q` ticks in FIFO order. Guarantees bounded **Response Time** for interactive workloads and eliminates starvation. As `Q` approaches the maximum burst time, RR converges toward FCFS; very small `Q` improves responsiveness at the expense of higher context-switch overhead.

### Performance Metric Formulas
For each process `P_i` with Arrival Time `AT`, Burst Time `BT`, First Execution Start Time `Start`, and Completion Time `CT`:

- **Turnaround Time:** `TAT = CT - AT` (total time from arrival to completion)
- **Waiting Time:** `WT = TAT - BT` (total time spent waiting in the ready queue)
- **Response Time:** `RT = Start - AT` (latency from arrival until first CPU execution)
- **CPU Utilization (%):** `(Total Busy Time / Total Makespan) × 100`
- **Throughput:** `Number of Processes / Total Makespan` (processes per time unit)

---

## 4. Preset Test Scenarios & Analytical Takeaways

### Scenario 1: Balanced Workload (`Q = 2`, Priority Non-Preemptive)
*Processes:* `P1(AT=0,BT=6,Pr=3)`, `P2(AT=1,BT=4,Pr=1)`, `P3(AT=2,BT=2,Pr=4)`, `P4(AT=3,BT=5,Pr=2)`, `P5(AT=4,BT=3,Pr=5)`

| Algorithm | Avg WT | Avg TAT | Avg RT | CPU Util | Context Switches |
| --- | ---: | ---: | ---: | ---: | ---: |
| FCFS | 7.00 | 11.00 | 7.00 | 100.0% | 4 |
| SJF | 6.00 | 10.00 | 6.00 | 100.0% | 4 |
| **SRTF** | **5.20** | **9.20** | 3.00 | 100.0% | 6 |
| Priority (NP) | 7.60 | 11.60 | 7.60 | 100.0% | 4 |
| **RR (Q=2)** | 9.00 | 13.00 | **2.80** | 100.0% | 10 |

- **Takeaway:** Clearly illustrates the fundamental OS trade-off: **SRTF** achieves the lowest average waiting time (`5.20`) and turnaround time (`9.20`), while **Round Robin** achieves the best average response time (`2.80`) by rotating all processes quickly, trading higher context-switch count (`10`) and longer turnaround (`13.00`).

---

### Scenario 2: FCFS Convoy Effect (`Q = 2`, Priority Non-Preemptive)
*Processes:* `P1(AT=0,BT=18,Pr=4)`, `P2(AT=1,BT=2,Pr=2)`, `P3(AT=2,BT=1,Pr=1)`, `P4(AT=3,BT=2,Pr=3)`

| Algorithm | Avg WT | Avg TAT | Avg RT | CPU Util | Context Switches |
| --- | ---: | ---: | ---: | ---: | ---: |
| FCFS | 13.25 | 19.00 | 13.25 | 100.0% | 3 |
| SJF | 13.00 | 18.75 | 13.00 | 100.0% | 3 |
| **SRTF** | **1.75** | **7.50** | **0.50** | 100.0% | 4 |
| Priority (NP) | 13.00 | 18.75 | 13.00 | 100.0% | 3 |
| RR (Q=2) | 3.00 | 8.75 | 1.75 | 100.0% | 5 |

- **Takeaway:** Because `P1` arrives at `t = 0` with an 18-tick burst, every non-preemptive algorithm (`FCFS`, `SJF`, `Priority NP`) forces short jobs `P2`, `P3`, and `P4` to wait until `t = 18`—the classic **Convoy Effect**. Preemptive **SRTF** slashes average waiting time by **86.8%** (from `13.25` down to `1.75`), and **Round Robin** similarly cuts it to `3.00`.

---

### Scenario 3: Preemption Showcase (`Q = 2`, Priority Preemptive)
*Processes:* `P1(AT=0,BT=8,Pr=3)`, `P2(AT=1,BT=4,Pr=2)`, `P3(AT=2,BT=2,Pr=1)`, `P4(AT=3,BT=1,Pr=4)`

| Algorithm | Avg WT | Avg TAT | Avg RT | CPU Util | Context Switches |
| --- | ---: | ---: | ---: | ---: | ---: |
| FCFS | 7.00 | 10.75 | 7.00 | 100.0% | 3 |
| SJF | 5.50 | 9.25 | 5.50 | 100.0% | 3 |
| **SRTF** | **2.75** | **6.50** | **0.25** | 100.0% | 5 |
| Priority (P) | 4.75 | 8.50 | 2.75 | 100.0% | 5 |
| RR (Q=2) | 5.00 | 8.75 | 2.00 | 100.0% | 6 |

- **Takeaway:** Demonstrates why **SRTF strictly outperforms non-preemptive SJF** on staggered arrivals. Under SJF, `P1` locks the CPU from `0` to `8`, yielding `5.50` Avg WT. Under SRTF, `P2` preempts `P1` at `t = 1`, `P3` preempts `P2` at `t = 2`, and `P3` wins the remaining-time tie against `P4` at `t = 3` (earlier arrival time), cutting Avg WT in half (`2.75`) and Avg RT to `0.25`.

---

### Scenario 4: Priority & Starvation Risk (`Q = 2`, Priority Preemptive)
*Processes:* `P1(AT=0,BT=5,Pr=5)`, `P2(AT=1,BT=4,Pr=1)`, `P3(AT=2,BT=3,Pr=2)`, `P4(AT=4,BT=3,Pr=1)`, `P5(AT=6,BT=2,Pr=2)`

| Algorithm | Avg WT | Avg TAT | Avg RT | CPU Util | Context Switches |
| --- | ---: | ---: | ---: | ---: | ---: |
| FCFS | 5.60 | 9.00 | 5.60 | 100.0% | 4 |
| **SJF** | **4.60** | **8.00** | 4.60 | 100.0% | 4 |
| **SRTF** | **4.60** | **8.00** | 4.60 | 100.0% | 4 |
| Priority (P) | 4.80 | 8.20 | **2.40** | 100.0% | 5 |
| RR (Q=2) | 8.80 | 12.20 | 2.60 | 100.0% | 9 |

- **Takeaway:** Although Priority (Preemptive) achieves strong overall response time (`2.40`) for high-priority tasks, inspecting individual process metrics reveals that low-priority `P1` (Priority `5`) is preempted at `t = 1` and cannot resume until `t = 13` (`WT = 12`, `CT = 17`). In a real OS with continuous high-priority arrivals, `P1` would starve indefinitely without **aging**. Round Robin guarantees `P1` makes steady progress every cycle.

---

### Scenario 5: Idle Gap Scenario (`Q = 2`, Priority Non-Preemptive)
*Processes:* `P1(AT=2,BT=3,Pr=2)`, `P2(AT=3,BT=2,Pr=1)`, `P3(AT=10,BT=4,Pr=3)`, `P4(AT=12,BT=2,Pr=1)`, `P5(AT=18,BT=2,Pr=2)`

| Algorithm | Avg WT | Avg TAT | Avg RT | CPU Util | Context Switches |
| --- | ---: | ---: | ---: | ---: | ---: |
| **FCFS** | **0.80** | **3.40** | 0.80 | 65.0% | 4 |
| **SJF** | **0.80** | **3.40** | 0.80 | 65.0% | 4 |
| **SRTF** | **0.80** | **3.40** | 0.80 | 65.0% | 4 |
| **Priority (NP)** | **0.80** | **3.40** | 0.80 | 65.0% | 4 |
| RR (Q=2) | 1.00 | 3.60 | **0.20** | 65.0% | 6 |

- **Takeaway:** Validates correct **CPU Idle Time** handling across all algorithms. With arrivals spaced apart, the Gantt chart explicitly shows `IDLE` intervals `[0, 2]`, `[7, 10]`, and `[16, 18]` (7 idle ticks out of 20 total ticks), yielding `13 / 20 = 65.0%` CPU utilization and `5 / 20 = 0.250` processes/tick throughput.

---

## 5. Verification & Commands
- **Run unit tests:** `npm test` (10 Vitest test cases covering all 5 algorithms, tie-breaking, preemption, RR simultaneous-arrival ordering, idle gaps, and mathematical identities across all presets).
- **Start local dev server:** `npm run dev`
- **Production build & type-check:** `npm run build`
