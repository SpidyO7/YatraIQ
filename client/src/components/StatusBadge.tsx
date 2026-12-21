import type { CongestionLevel, DisruptionSeverity } from '../types';

export function CongestionBadge({ level }: { level: CongestionLevel }) {
  const map: Record<CongestionLevel, { dot: string; label: string; text: string }> = {
    low: { dot: 'bg-emerald-500', label: 'Low congestion', text: 'text-emerald-700 dark:text-emerald-400' },
    moderate: { dot: 'bg-amber-500', label: 'Moderate', text: 'text-amber-700 dark:text-amber-400' },
    high: { dot: 'bg-orange-500', label: 'Heavy', text: 'text-orange-700 dark:text-orange-400' },
    severe: { dot: 'bg-rose-500', label: 'Severe', text: 'text-rose-700 dark:text-rose-400' },
  };
  const cfg = map[level];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: DisruptionSeverity }) {
  const map: Record<DisruptionSeverity, { classes: string; label: string }> = {
    low: {
      classes: 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-900',
      label: 'Low impact',
    },
    moderate: {
      classes: 'border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/40',
      label: 'Moderate',
    },
    high: {
      classes: 'border-orange-200 dark:border-orange-900/60 text-orange-700 dark:text-orange-300 bg-orange-50/70 dark:bg-orange-950/40',
      label: 'High impact',
    },
    critical: {
      classes: 'border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 bg-rose-50/80 dark:bg-rose-950/40',
      label: 'Critical',
    },
  };
  const cfg = map[severity];
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
}

export function ReliabilityBadge({
  score,
  tier,
}: {
  score: number;
  tier: 'Reliable' | 'Moderate' | 'Volatile';
}) {
  const color =
    tier === 'Reliable'
      ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60'
      : tier === 'Moderate'
        ? 'text-amber-700 dark:text-amber-400 bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60'
        : 'text-rose-700 dark:text-rose-400 bg-rose-50/80 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${color}`}>
      <span className="font-mono-num font-semibold">{score}</span>
      <span className="opacity-80">{tier}</span>
    </span>
  );
}
