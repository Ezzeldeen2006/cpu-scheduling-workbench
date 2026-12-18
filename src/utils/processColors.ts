export interface ProcessColorStyle {
  /** Solid background class for Gantt bars */
  barBg: string;
  /** Border class for Gantt bars and chips */
  border: string;
  /** Subtle tinted pill background */
  pillBg: string;
  /** Accessible foreground text color */
  text: string;
  /** Solid dot color for tables and legends */
  dot: string;
  /** Raw hex color for charts/glows */
  hex: string;
}

const PALETTE: ProcessColorStyle[] = [
  {
    barBg: 'bg-sky-500/85 hover:bg-sky-400/95',
    border: 'border-sky-400/60',
    pillBg: 'bg-sky-500/15',
    text: 'text-sky-200',
    dot: 'bg-sky-400',
    hex: '#38bdf8',
  },
  {
    barBg: 'bg-emerald-500/85 hover:bg-emerald-400/95',
    border: 'border-emerald-400/60',
    pillBg: 'bg-emerald-500/15',
    text: 'text-emerald-200',
    dot: 'bg-emerald-400',
    hex: '#34d399',
  },
  {
    barBg: 'bg-violet-500/85 hover:bg-violet-400/95',
    border: 'border-violet-400/60',
    pillBg: 'bg-violet-500/15',
    text: 'text-violet-200',
    dot: 'bg-violet-400',
    hex: '#a78bfa',
  },
  {
    barBg: 'bg-amber-500/85 hover:bg-amber-400/95',
    border: 'border-amber-400/60',
    pillBg: 'bg-amber-500/15',
    text: 'text-amber-200',
    dot: 'bg-amber-400',
    hex: '#fbbf24',
  },
  {
    barBg: 'bg-rose-500/85 hover:bg-rose-400/95',
    border: 'border-rose-400/60',
    pillBg: 'bg-rose-500/15',
    text: 'text-rose-200',
    dot: 'bg-rose-400',
    hex: '#fb7185',
  },
  {
    barBg: 'bg-cyan-500/85 hover:bg-cyan-400/95',
    border: 'border-cyan-400/60',
    pillBg: 'bg-cyan-500/15',
    text: 'text-cyan-200',
    dot: 'bg-cyan-400',
    hex: '#22d3ee',
  },
  {
    barBg: 'bg-fuchsia-500/85 hover:bg-fuchsia-400/95',
    border: 'border-fuchsia-400/60',
    pillBg: 'bg-fuchsia-500/15',
    text: 'text-fuchsia-200',
    dot: 'bg-fuchsia-400',
    hex: '#e879f9',
  },
  {
    barBg: 'bg-orange-500/85 hover:bg-orange-400/95',
    border: 'border-orange-400/60',
    pillBg: 'bg-orange-500/15',
    text: 'text-orange-200',
    dot: 'bg-orange-400',
    hex: '#fb923c',
  },
  {
    barBg: 'bg-teal-500/85 hover:bg-teal-400/95',
    border: 'border-teal-400/60',
    pillBg: 'bg-teal-500/15',
    text: 'text-teal-200',
    dot: 'bg-teal-400',
    hex: '#2dd4bf',
  },
  {
    barBg: 'bg-indigo-500/85 hover:bg-indigo-400/95',
    border: 'border-indigo-400/60',
    pillBg: 'bg-indigo-500/15',
    text: 'text-indigo-200',
    dot: 'bg-indigo-400',
    hex: '#818cf8',
  },
];

export const IDLE_STYLE: ProcessColorStyle = {
  barBg: 'bg-idle-hatch',
  border: 'border-zinc-700',
  pillBg: 'bg-zinc-800/80',
  text: 'text-zinc-400',
  dot: 'bg-zinc-500',
  hex: '#71717a',
};

/**
 * Deterministically maps a Process ID (e.g., "P1", "P2") to a high-contrast accent style.
 * Uses trailing number if present so P1..P10 receive distinct sequential colors.
 */
export function getProcessColor(pid: string): ProcessColorStyle {
  if (pid === 'IDLE') return IDLE_STYLE;

  const numMatch = pid.match(/(\d+)$/);
  if (numMatch) {
    const idx = Math.max(0, parseInt(numMatch[1], 10) - 1) % PALETTE.length;
    return PALETTE[idx];
  }

  let hash = 0;
  for (let i = 0; i < pid.length; i++) {
    hash = (hash * 31 + pid.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}
