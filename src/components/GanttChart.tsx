import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  FastForward,
} from 'lucide-react';
import type { AlgorithmResult, GanttSegment } from '../engine';
import { getProcessColor, IDLE_STYLE } from '../utils/processColors';

interface GanttChartProps {
  result: AlgorithmResult;
}

type PlaybackSpeed = 0.5 | 1 | 2;

export const GanttChart: React.FC<GanttChartProps> = ({ result }) => {
  const totalTime = result.metrics.totalTime;
  const [currentTick, setCurrentTick] = useState<number>(totalTime);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [hoveredSegment, setHoveredSegment] = useState<{
    segment: GanttSegment;
    index: number;
  } | null>(null);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTick(totalTime);
  }, [result, totalTime]);

  useEffect(() => {
    if (!isPlaying || totalTime === 0) return;

    const intervalMs = Math.round(700 / speed);
    const timer = window.setInterval(() => {
      setCurrentTick((prev) => {
        if (prev >= totalTime) {
          setIsPlaying(false);
          return totalTime;
        }
        const next = prev + 1;
        if (next >= totalTime) {
          setIsPlaying(false);
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, speed, totalTime]);

  const handleTogglePlay = () => {
    if (totalTime === 0) return;
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (currentTick >= totalTime) {
      setCurrentTick(0);
    }
    setIsPlaying(true);
  };

  const handleStepBack = () => {
    setIsPlaying(false);
    setCurrentTick((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    setCurrentTick((prev) => Math.min(totalTime, prev + 1));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentTick(0);
  };

  const handleJumpEnd = () => {
    setIsPlaying(false);
    setCurrentTick(totalTime);
  };

  const boundaryTicks = useMemo(() => {
    const set = new Set<number>();
    for (const seg of result.gantt) {
      set.add(seg.startTime);
      set.add(seg.endTime);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [result.gantt]);

  const activeStep =
    result.steps[Math.min(currentTick, Math.max(0, result.steps.length - 1))] ?? null;

  const minTrackWidthPx = Math.max(640, totalTime * 40);
  const revealedUntil = currentTick >= totalTime ? totalTime : currentTick + 1;
  const playheadPercent = totalTime > 0 ? Math.min(100, (revealedUntil / totalTime) * 100) : 0;

  if (result.gantt.length === 0) {
    return (
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-6 text-center text-base text-zinc-300">
        Add at least one valid process to view the Gantt chart.
      </section>
    );
  }

  const runningColor = activeStep?.runningPid
    ? getProcessColor(activeStep.runningPid)
    : IDLE_STYLE;

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/75 p-5 shadow-lg shadow-black/25">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-sky-400" />
            <h3 className="text-lg font-bold tracking-tight text-zinc-100">
              Gantt Chart — {result.algorithmName}
            </h3>
          </div>
          <p className="mt-1 text-sm text-zinc-300">{result.description}</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-1.5 font-mono text-sm">
          <span className="text-zinc-400">Clock:</span>
          <span className="font-bold text-sky-300">t = {currentTick}</span>
          <span className="text-zinc-500">/ {totalTime}</span>
        </div>
      </div>

      {/* Gantt Timeline */}
      <div className="relative mb-3">
        <div className="overflow-x-auto pb-2 pt-1">
          <div
            className="relative"
            style={{ minWidth: `${minTrackWidthPx}px`, width: '100%' }}
          >
            {/* Bar Track */}
            <div className="relative flex h-16 w-full overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950 shadow-inner">
              {result.gantt.map((seg, idx) => {
                const duration = seg.endTime - seg.startTime;
                const widthPct = (duration / totalTime) * 100;
                const isIdle = seg.pid === 'IDLE';
                const style = getProcessColor(seg.pid);

                const isPast = seg.endTime <= revealedUntil;
                const isCurrent =
                  currentTick < totalTime &&
                  currentTick >= seg.startTime &&
                  currentTick < seg.endTime;
                const isFuture = seg.startTime >= revealedUntil;

                return (
                  <div
                    key={`${seg.pid}-${seg.startTime}-${idx}`}
                    style={{ width: `${widthPct}%` }}
                    onMouseEnter={() => setHoveredSegment({ segment: seg, index: idx })}
                    onMouseLeave={() => setHoveredSegment(null)}
                    onClick={() => {
                      setIsPlaying(false);
                      setCurrentTick(seg.startTime);
                    }}
                    className={`relative flex h-full cursor-pointer select-none flex-col items-center justify-center border-r border-zinc-950/80 transition-opacity duration-150 last:border-r-0 ${
                      style.barBg
                    } ${isFuture ? 'opacity-25' : isPast ? 'opacity-100' : 'opacity-95'} ${
                      isCurrent ? 'ring-2 ring-inset ring-white' : ''
                    }`}
                  >
                    <span
                      className={`font-mono font-bold tracking-tight ${
                        isIdle
                          ? 'text-xs text-zinc-300'
                          : 'text-base text-zinc-950 drop-shadow-sm'
                      }`}
                    >
                      {seg.pid}
                    </span>
                    {duration >= 2 && (
                      <span
                        className={`font-mono text-xs leading-none ${
                          isIdle ? 'text-zinc-400' : 'font-semibold text-zinc-950/80'
                        }`}
                      >
                        {duration}u
                      </span>
                    )}
                    {seg.outcome === 'preempted' && (
                      <span
                        className="absolute right-1 top-1 h-2 w-2 rounded-full bg-zinc-950/80"
                        title="Preempted at end of segment"
                      />
                    )}
                  </div>
                );
              })}

              {currentTick < totalTime && (
                <div
                  className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.95)] transition-all duration-150"
                  style={{ left: `${playheadPercent}%` }}
                />
              )}
            </div>

            {/* Boundary Tick Labels */}
            <div className="relative mt-2 h-6 w-full select-none">
              {boundaryTicks.map((tick) => {
                const leftPct = (tick / totalTime) * 100;
                const isFirst = tick === 0;
                const isLast = tick === totalTime;
                const translateClass = isFirst
                  ? 'translate-x-0'
                  : isLast
                    ? '-translate-x-full'
                    : '-translate-x-1/2';

                return (
                  <div
                    key={tick}
                    style={{ left: `${leftPct}%` }}
                    className={`absolute top-0 flex flex-col items-center ${translateClass}`}
                  >
                    <div className="h-1.5 w-px bg-zinc-500" />
                    <span
                      className={`mt-0.5 font-mono text-xs leading-none ${
                        tick === currentTick
                          ? 'font-bold text-sky-300'
                          : 'font-medium text-zinc-300'
                      }`}
                    >
                      {tick}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Segment Hover Inspector */}
        <div className="mt-2 flex min-h-[2.75rem] flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/80 px-4 py-2 text-sm">
          {hoveredSegment ? (
            <>
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-2 font-mono font-bold text-zinc-100">
                  <span
                    className={`h-3 w-3 rounded-full ${getProcessColor(hoveredSegment.segment.pid).dot}`}
                  />
                  {hoveredSegment.segment.pid === 'IDLE'
                    ? 'CPU IDLE'
                    : hoveredSegment.segment.pid}
                </span>
                <span className="font-mono text-zinc-200">
                  Interval: [{hoveredSegment.segment.startTime}, {hoveredSegment.segment.endTime}]
                  <span className="ml-1.5 text-zinc-400">
                    ({hoveredSegment.segment.endTime - hoveredSegment.segment.startTime} ticks)
                  </span>
                </span>
                {hoveredSegment.segment.pid !== 'IDLE' && (
                  <span className="font-mono text-zinc-200">
                    Remaining after:{' '}
                    <span className="font-bold text-white">
                      {hoveredSegment.segment.remainingAfter}
                    </span>
                  </span>
                )}
              </div>
              <span
                className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                  hoveredSegment.segment.outcome === 'completed'
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    : hoveredSegment.segment.outcome === 'preempted'
                      ? 'border border-amber-500/40 bg-amber-500/15 text-amber-200'
                      : 'border border-zinc-700 bg-zinc-800 text-zinc-300'
                }`}
              >
                {hoveredSegment.segment.outcome === 'completed'
                  ? 'Completed'
                  : hoveredSegment.segment.outcome === 'preempted'
                    ? 'Preempted'
                    : 'CPU Idle'}
              </span>
            </>
          ) : (
            <span className="text-sm text-zinc-400">
              Hover any block to inspect its interval, remaining burst &amp; preemption status — click any block to jump there.
            </span>
          )}
        </div>
      </div>

      {/* Playback Controls Bar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800"
            title="Reset to t = 0"
            aria-label="Reset playback"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleStepBack}
            disabled={currentTick <= 0}
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-35"
            title="Step Back (-1 tick)"
            aria-label="Step back"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-sky-400"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4 fill-current" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                {currentTick >= totalTime ? 'Replay' : 'Play'}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleStepForward}
            disabled={currentTick >= totalTime}
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-35"
            title="Step Forward (+1 tick)"
            aria-label="Step forward"
          >
            <SkipForward className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleJumpEnd}
            disabled={currentTick >= totalTime}
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-35"
            title="Jump to completion"
            aria-label="Jump to end"
          >
            <FastForward className="h-4 w-4" />
          </button>
        </div>

        {/* Scrubber */}
        <div className="flex min-w-[160px] flex-1 items-center gap-3">
          <input
            type="range"
            min={0}
            max={totalTime}
            value={currentTick}
            onChange={(e) => {
              setIsPlaying(false);
              setCurrentTick(parseInt(e.target.value, 10));
            }}
            aria-label="Simulation timeline scrubber"
            className="h-2 w-full cursor-pointer accent-sky-400"
          />
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 p-1">
          {([0.5, 1, 2] as PlaybackSpeed[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition ${
                speed === s
                  ? 'bg-sky-500/25 text-sky-200'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Live CPU & Ready Queue Visualizer */}
      {activeStep && (
        <div className="mt-3.5 grid grid-cols-1 gap-3.5 md:grid-cols-12">
          {/* Running CPU Card */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 md:col-span-4">
            <div className="mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-4 w-4 text-sky-400" />
                Running on CPU
              </span>
              <span className="font-mono text-xs text-zinc-400">
                {currentTick < totalTime ? `[${currentTick}, ${currentTick + 1})` : 'DONE'}
              </span>
            </div>

            {activeStep.runningPid ? (
              <div
                className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 ${runningColor.border} ${runningColor.pillBg}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`h-3 w-3 animate-pulse rounded-full ${runningColor.dot}`} />
                  <span className={`font-mono text-base font-bold ${runningColor.text}`}>
                    {activeStep.runningPid}
                  </span>
                </div>
                <span className="font-mono text-sm font-medium text-zinc-200">
                  rem: {activeStep.remainingTimes[activeStep.runningPid] ?? 0}
                </span>
              </div>
            ) : currentTick >= totalTime ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-2.5 text-sm font-medium text-emerald-200">
                <CheckCircle2 className="h-4 w-4" />
                All processes completed
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-zinc-700 bg-idle-hatch px-3.5 py-2.5 font-mono text-sm text-zinc-300">
                <span>CPU IDLE</span>
                <span>waiting...</span>
              </div>
            )}
          </div>

          {/* Ready Queue Card */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 md:col-span-8">
            <div className="mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-amber-400" />
                Ready Queue ({activeStep.readyQueue.length})
              </span>
              <span className="font-mono text-xs text-zinc-400">HEAD → TAIL</span>
            </div>

            {activeStep.readyQueue.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {activeStep.readyQueue.map((pid, idx) => {
                  const c = getProcessColor(pid);
                  return (
                    <div
                      key={`${pid}-${idx}`}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-sm ${c.border} ${c.pillBg}`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                      <span className={`font-bold ${c.text}`}>{pid}</span>
                      <span className="text-xs text-zinc-300">
                        rem: {activeStep.remainingTimes[pid] ?? 0}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-zinc-700 px-3.5 py-2 text-sm text-zinc-400">
                Ready queue is empty at t = {activeStep.time}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-2.5 text-sm">
              <span className="text-zinc-200">
                <span className="font-mono text-zinc-400">Event:</span> {activeStep.event}
              </span>
              {activeStep.completedPids.length > 0 && (
                <span className="font-mono text-sm text-zinc-300">
                  Done:{' '}
                  <span className="font-semibold text-emerald-300">
                    {activeStep.completedPids.join(', ')}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
