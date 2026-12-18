import React, { useMemo, useState } from 'react';
import {
  Cpu,
  FileJson,
  FileSpreadsheet,
  GitCompare,
  Minus,
  Plus,
  Sliders,
} from 'lucide-react';
import {
  compareAllAlgorithms,
  generateRandomProcesses,
  PRESET_SCENARIOS,
  runAlgorithm,
  type AlgorithmId,
  type PresetScenario,
  type Process,
} from './engine';
import { CompareView } from './components/CompareView';
import { GanttChart } from './components/GanttChart';
import { KpiSummary } from './components/KpiSummary';
import { MetricsTable } from './components/MetricsTable';
import { PresetBar, WorkloadBuilder } from './components/WorkloadBuilder';
import { exportAsCSV, exportAsJSON } from './utils/exportData';

type ActiveTab = AlgorithmId | 'compare';

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'fcfs', label: 'FCFS' },
  { id: 'sjf', label: 'SJF' },
  { id: 'srtf', label: 'SRTF' },
  { id: 'priority', label: 'Priority' },
  { id: 'rr', label: 'Round Robin' },
  { id: 'compare', label: 'Compare All (5)' },
];

export const App: React.FC = () => {
  const defaultPreset = PRESET_SCENARIOS[0];

  const [processes, setProcesses] = useState<Process[]>(() =>
    defaultPreset.processes.map((p) => ({ ...p })),
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(defaultPreset.id);
  const [activeTab, setActiveTab] = useState<ActiveTab>('fcfs');
  const [timeQuantum, setTimeQuantum] = useState<number>(defaultPreset.recommendedQuantum);
  const [priorityPreemptive, setPriorityPreemptive] = useState<boolean>(
    defaultPreset.recommendedPriorityPreemptive,
  );

  const options = useMemo(
    () => ({ timeQuantum, priorityPreemptive }),
    [timeQuantum, priorityPreemptive],
  );

  const activeAlgorithmId: AlgorithmId = activeTab === 'compare' ? 'fcfs' : activeTab;

  const activeResult = useMemo(
    () => runAlgorithm(activeAlgorithmId, processes, options),
    [activeAlgorithmId, processes, options],
  );

  const comparison = useMemo(
    () => compareAllAlgorithms(processes, options),
    [processes, options],
  );

  const scenarioName = useMemo(() => {
    const found = PRESET_SCENARIOS.find((p) => p.id === activePresetId);
    return found ? found.name : 'Custom Workload';
  }, [activePresetId]);

  const handleSelectPreset = (preset: PresetScenario) => {
    setProcesses(preset.processes.map((p) => ({ ...p })));
    setActivePresetId(preset.id);
    setTimeQuantum(preset.recommendedQuantum);
    setPriorityPreemptive(preset.recommendedPriorityPreemptive);
  };

  const handleChangeProcesses = (next: Process[]) => {
    setProcesses(next);
    setActivePresetId(null);
  };

  const handleRandomize = () => {
    setProcesses((prev) =>
      generateRandomProcesses(
        prev.length,
        prev.map((p) => p.id),
      ),
    );
    setActivePresetId(null);
  };

  const handleExportJSON = () => {
    exportAsJSON({
      scenarioName,
      processes,
      activeResult,
      comparison,
    });
  };

  const handleExportCSV = () => {
    exportAsCSV({
      mode: activeTab === 'compare' ? 'compare' : 'single',
      scenarioName,
      activeResult,
      comparison,
    });
  };

  const showQuantumControl = activeTab === 'rr' || activeTab === 'compare';
  const showPriorityToggle = activeTab === 'priority' || activeTab === 'compare';

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-emerald-400 to-violet-500" />

      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-500/40 bg-sky-500/15 text-sky-400 shadow-inner">
              <Cpu className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                CPU Scheduling Workbench
              </h1>
              <p className="text-sm text-zinc-300">
                Operating Systems Simulator · FCFS · SJF · SRTF · Priority · Round Robin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm font-medium text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
              title="Download CSV table for reports"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm font-medium text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
              title="Download full scenario and metrics as JSON"
            >
              <FileJson className="h-4 w-4 text-sky-400" />
              Export JSON
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto flex max-w-[1440px] flex-col gap-5 px-5 py-6 sm:px-6">
        {/* 1. Full-Width Preset Scenarios Bar */}
        <PresetBar
          activePresetId={activePresetId}
          onSelectPreset={handleSelectPreset}
        />

        {/* 2. Prominent Algorithm Selector & Live Parameters Bar */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-4 shadow-lg shadow-black/25">
          <div className="flex flex-wrap items-center gap-2">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const isCompare = tab.id === 'compare';
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? isCompare
                        ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-950/60'
                        : 'bg-sky-500 text-zinc-950 shadow-md shadow-sky-950/60'
                      : isCompare
                        ? 'ml-auto border border-emerald-500/40 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/20'
                        : 'border border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-zinc-600 hover:bg-zinc-800'
                  }`}
                >
                  {isCompare && <GitCompare className="h-4 w-4" />}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {(showQuantumControl || showPriorityToggle) && (
            <div className="mt-3.5 flex flex-wrap items-center gap-4 border-t border-zinc-800 pt-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Sliders className="h-4 w-4 text-zinc-300" />
                Parameters
              </div>

              {showQuantumControl && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2">
                  <label
                    htmlFor="rr-quantum-slider"
                    className="text-sm font-medium text-zinc-200"
                  >
                    Round Robin Quantum:
                  </label>
                  <button
                    type="button"
                    onClick={() => setTimeQuantum((q) => Math.max(1, q - 1))}
                    disabled={timeQuantum <= 1}
                    aria-label="Decrease time quantum"
                    className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-200 hover:bg-zinc-800 disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    id="rr-quantum-slider"
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    value={timeQuantum}
                    onChange={(e) => setTimeQuantum(parseInt(e.target.value, 10))}
                    className="h-2 w-32 cursor-pointer accent-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => setTimeQuantum((q) => Math.min(10, q + 1))}
                    disabled={timeQuantum >= 10}
                    aria-label="Increase time quantum"
                    className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-200 hover:bg-zinc-800 disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[3.75rem] rounded-md bg-sky-500/20 px-2.5 py-1 text-center font-mono text-sm font-bold text-sky-200">
                    Q = {timeQuantum}
                  </span>
                </div>
              )}

              {showPriorityToggle && (
                <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2">
                  <span className="text-sm font-medium text-zinc-200">Priority Mode:</span>
                  <div className="inline-flex rounded-lg border border-zinc-700 bg-zinc-900 p-0.5">
                    <button
                      type="button"
                      onClick={() => setPriorityPreemptive(false)}
                      className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                        !priorityPreemptive
                          ? 'bg-amber-500/25 text-amber-200'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      Non-Preemptive
                    </button>
                    <button
                      type="button"
                      onClick={() => setPriorityPreemptive(true)}
                      className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                        priorityPreemptive
                          ? 'bg-amber-500/25 text-amber-200'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      Preemptive
                    </button>
                  </div>
                  <span className="font-mono text-xs text-amber-300">(1 = highest)</span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 3. Main Simulation Stage or Compare All */}
        {activeTab === 'compare' ? (
          <>
            <CompareView
              comparison={comparison}
              onSelectAlgorithm={(algoId) => setActiveTab(algoId)}
            />
            <WorkloadBuilder
              processes={processes}
              onChangeProcesses={handleChangeProcesses}
              onRandomize={handleRandomize}
            />
          </>
        ) : (
          <>
            {/* KPI Strip */}
            <KpiSummary metrics={activeResult.metrics} />

            {/* Full-Width Gantt Chart + Live CPU / Ready Queue */}
            <GanttChart result={activeResult} />

            {/* Spacious 2-Column Split: Editable Workload + Per-Process Metrics */}
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
              <div className="xl:col-span-5">
                <WorkloadBuilder
                  processes={processes}
                  onChangeProcesses={handleChangeProcesses}
                  onRandomize={handleRandomize}
                />
              </div>
              <div className="xl:col-span-7">
                <MetricsTable result={activeResult} />
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="mt-8 border-t border-zinc-900 py-5 text-center text-sm text-zinc-400">
        CPU Scheduling Workbench · Tie-breaking: Arrival Time → PID · Priority: Lower # = Higher Priority · RR: New Arrivals Enqueued Before Quantum-Expired Process
      </footer>
    </div>
  );
};

export default App;
