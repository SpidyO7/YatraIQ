import { Clock, Database, Sparkles } from 'lucide-react';
import { formatRelativeTime } from '../api/client';
import type { DataProvenance } from '../types';

export function DataBadge({
  provenance,
  timestamp,
  label,
}: {
  provenance: DataProvenance;
  timestamp?: string;
  label?: string;
}) {
  const styles: Record<DataProvenance, { text: string; classes: string; icon: typeof Database }> = {
    demo: {
      text: label || 'Demo dataset',
      classes:
        'border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900/60',
      icon: Database,
    },
    predicted: {
      text: label || 'Predicted',
      classes:
        'border-blue-200 dark:border-blue-900/70 text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/40',
      icon: Sparkles,
    },
    cached: {
      text: label || 'Cached',
      classes:
        'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 bg-zinc-100/80 dark:bg-zinc-900',
      icon: Clock,
    },
    live: {
      text: label || 'Live',
      classes:
        'border-emerald-200 dark:border-emerald-900/70 text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40',
      icon: Database,
    },
  };

  const cfg = styles[provenance];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight ${cfg.classes}`}
      title={timestamp ? `Updated ${new Date(timestamp).toLocaleString()}` : cfg.text}
    >
      <Icon className="h-3 w-3 opacity-80" />
      <span>{cfg.text}</span>
      {timestamp && (
        <span className="font-mono-num opacity-70">· {formatRelativeTime(timestamp)}</span>
      )}
    </span>
  );
}
