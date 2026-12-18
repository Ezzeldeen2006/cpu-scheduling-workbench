import React from 'react';
import { Plus, Shuffle, Trash2, Sparkles, Info } from 'lucide-react';
import { PRESET_SCENARIOS, type PresetScenario, type Process } from '../engine';
import { getProcessColor } from '../utils/processColors';

interface PresetBarProps {
  activePresetId: string | null;
  onSelectPreset: (preset: PresetScenario) => void;
}

export const PresetBar: React.FC<PresetBarProps> = ({
  activePresetId,
  onSelectPreset,
}) => {
  const activePreset = PRESET_SCENARIOS.find((p) => p.id === activePresetId) ?? null;

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-4 shadow-lg shadow-black/25">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-sky-400" />
          <h2 className="text-base font-semibold tracking-tight text-zinc-100">
            Preset Scenarios
          </h2>
          <span className="text-sm text-zinc-400">
            — Click a scenario to load a classic OS test case
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {PRESET_SCENARIOS.map((preset) => {
          const isActive = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className={`group flex flex-col items-start rounded-xl border px-3.5 py-3 text-left transition-all ${
                isActive
                  ? 'border-sky-400/80 bg-sky-500/15 shadow-md shadow-sky-950/50 ring-1 ring-sky-400/30'
                  : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-600 hover:bg-zinc-800/70'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`text-sm font-semibold ${
                    isActive ? 'text-sky-200' : 'text-zinc-100'
                  }`}
                >
                  {preset.name}
                </span>
              </div>
              <span className="mt-1 text-xs leading-relaxed text-zinc-300">
                {preset.tagline}
              </span>
            </button>
          );
        })}
      </div>

      {activePreset && (
        <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-sm leading-relaxed text-sky-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
          <span>
            <strong className="font-semibold text-sky-300">OS Takeaway:</strong>{' '}
            {activePreset.concept}
          </span>
        </div>
      )}
    </section>
  );
};

interface WorkloadBuilderProps {
  processes: Process[];
  onChangeProcesses: (next: Process[]) => void;
  onRandomize: () => void;
}

export const WorkloadBuilder: React.FC<WorkloadBuilderProps> = ({
  processes,
  onChangeProcesses,
  onRandomize,
}) => {
  const handleFieldChange = (
    index: number,
    field: keyof Process,
    rawValue: string,
  ) => {
    const updated = processes.map((proc, i) => {
      if (i !== index) return proc;
      if (field === 'id') {
        return { ...proc, id: rawValue.slice(0, 8) };
      }
      const parsed = parseInt(rawValue, 10);
      if (field === 'arrivalTime') {
        return {
          ...proc,
          arrivalTime: Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(99, parsed)),
        };
      }
      if (field === 'burstTime') {
        return {
          ...proc,
          burstTime: Number.isNaN(parsed) ? 1 : Math.max(1, Math.min(50, parsed)),
        };
      }
      return {
        ...proc,
        priority: Number.isNaN(parsed) ? 1 : Math.max(1, Math.min(20, parsed)),
      };
    });
    onChangeProcesses(updated);
  };

  const handleAddProcess = () => {
    const existingNums = processes
      .map((p) => {
        const m = p.id.match(/(\d+)$/);
        return m ? parseInt(m[1], 10) : 0;
      })
      .filter((n) => n > 0);
    const nextNum =
      existingNums.length > 0 ? Math.max(...existingNums) + 1 : processes.length + 1;
    const maxAT =
      processes.length > 0 ? Math.max(...processes.map((p) => p.arrivalTime)) : 0;

    onChangeProcesses([
      ...processes,
      {
        id: `P${nextNum}`,
        arrivalTime: maxAT + 1,
        burstTime: 3,
        priority: Math.min(5, (processes.length % 5) + 1),
      },
    ]);
  };

  const handleDeleteProcess = (index: number) => {
    if (processes.length <= 1) return;
    onChangeProcesses(processes.filter((_, i) => i !== index));
  };

  const totalBurst = processes.reduce((sum, p) => sum + p.burstTime, 0);

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-5 shadow-lg shadow-black/25">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-zinc-100">
            Process Workload
          </h2>
          <p className="mt-0.5 text-sm text-zinc-300">
            {processes.length} processes · Total Burst ={' '}
            <span className="font-mono font-semibold text-zinc-100">{totalBurst}</span> ticks
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRandomize}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-700"
            title="Generate randomized workload"
          >
            <Shuffle className="h-4 w-4 text-zinc-300" />
            Randomize
          </button>
          <button
            type="button"
            onClick={handleAddProcess}
            disabled={processes.length >= 10}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Add Process
          </button>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-2 text-sm">
        <span className="text-zinc-200">Priority Rule:</span>
        <span className="font-mono font-semibold text-amber-300">
          Lower # = Higher Priority (1 is highest)
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-zinc-800 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <th className="py-2.5 pr-2">Process</th>
              <th className="px-2 py-2.5 text-center">Arrival</th>
              <th className="px-2 py-2.5 text-center">Burst</th>
              <th className="px-2 py-2.5 text-center">Priority</th>
              <th className="w-10 py-2.5 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {processes.map((proc, index) => {
              const color = getProcessColor(proc.id);
              return (
                <tr
                  key={`${index}-${proc.id}`}
                  className="transition-colors hover:bg-zinc-800/35"
                >
                  <td className="py-2 pr-2">
                    <div className="flex items-center gap-2.5">
                      <span className={`h-3 w-3 shrink-0 rounded-full ${color.dot}`} />
                      <input
                        type="text"
                        aria-label={`Process ID row ${index + 1}`}
                        value={proc.id}
                        onChange={(e) => handleFieldChange(index, 'id', e.target.value)}
                        className="w-16 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-sm font-semibold text-zinc-100 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-500/30"
                      />
                    </div>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min={0}
                      max={99}
                      aria-label={`${proc.id} Arrival Time`}
                      value={proc.arrivalTime}
                      onChange={(e) => handleFieldChange(index, 'arrivalTime', e.target.value)}
                      className="w-full min-w-[4rem] rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-center font-mono text-sm font-medium text-zinc-100 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-500/30"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min={1}
                      max={50}
                      aria-label={`${proc.id} Burst Time`}
                      value={proc.burstTime}
                      onChange={(e) => handleFieldChange(index, 'burstTime', e.target.value)}
                      className="w-full min-w-[4rem] rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-center font-mono text-sm font-medium text-zinc-100 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-500/30"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min={1}
                      max={20}
                      aria-label={`${proc.id} Priority`}
                      value={proc.priority}
                      onChange={(e) => handleFieldChange(index, 'priority', e.target.value)}
                      className="w-full min-w-[4rem] rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-center font-mono text-sm font-semibold text-amber-200 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-500/30"
                    />
                  </td>
                  <td className="py-2 pl-1 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteProcess(index)}
                      disabled={processes.length <= 1}
                      aria-label={`Remove ${proc.id}`}
                      className="rounded-lg p-2 text-zinc-400 transition hover:bg-rose-500/15 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-25"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
