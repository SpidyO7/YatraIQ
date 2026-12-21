import { AlertTriangle, Bookmark, Calendar, Clock, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, formatDuration } from '../api/client';
import { DataBadge } from '../components/DataBadge';
import { RouteMap } from '../components/RouteMap';
import { CongestionBadge, ReliabilityBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { RoadRoute, TrafficAnalysis } from '../types';

const TODAY_ISO = new Date().toISOString().slice(0, 10);

export function TrafficPage() {
  const { selectedRouteId, setSelectedRouteId, saveTrip } = useApp();
  const [routes, setRoutes] = useState<RoadRoute[]>([]);
  const [targetDate, setTargetDate] = useState(TODAY_ISO);
  const [targetTime, setTargetTime] = useState('18:30');
  const [analysis, setAnalysis] = useState<TrafficAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getRoadRoutes()
      .then((res) => setRoutes(res.routes))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getTrafficAnalysis(selectedRouteId, targetDate, targetTime)
      .then((res) => {
        if (!cancelled) setAnalysis(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load traffic analysis.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRouteId, targetDate, targetTime]);

  const primaryRoutes = routes.filter((r) => r.variant === 'fastest');

  return (
    <div className="animate-in mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Traffic Intelligence
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Predict road conditions at your planned departure time with 7-day historical weekday vs
            weekend analysis.
          </p>
        </div>
        {analysis && (
          <div className="flex flex-wrap items-center gap-2">
            <DataBadge provenance="demo" label="7-day sample observations" timestamp={analysis.meta.lastUpdated} />
            <DataBadge provenance="predicted" label={`${analysis.prediction.confidencePct}% confidence`} />
          </div>
        )}
      </div>

      {/* Control Bar */}
      <div className="card mt-6 grid gap-3 p-4 md:grid-cols-12">
        <div className="md:col-span-5">
          <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Highway corridor & variant
          </label>
          <select
            value={selectedRouteId}
            onChange={(e) => setSelectedRouteId(e.target.value)}
            className="input-base h-9 w-full px-3 text-sm"
          >
            {primaryRoutes.map((cor) => (
              <optgroup key={cor.corridorKey} label={`${cor.origin} → ${cor.destination}`}>
                {routes
                  .filter((r) => r.corridorKey === cor.corridorKey)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.variant.replace('_', ' ')}) · {r.distanceKm} km
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Planned date (day-of-week matters)
          </label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="input-base font-mono-num h-9 w-full pr-2 pl-8 text-xs"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Departure time
          </label>
          <div className="relative">
            <Clock className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="time"
              value={targetTime}
              onChange={(e) => setTargetTime(e.target.value)}
              className="input-base font-mono-num h-9 w-full pr-2 pl-8 text-xs"
            />
          </div>
        </div>

        <div className="flex items-end md:col-span-2">
          <button
            disabled={!analysis}
            onClick={() =>
              analysis &&
              saveTrip({
                tripType: 'road',
                title: `${analysis.route.origin} → ${analysis.route.destination} (${analysis.route.highway})`,
                origin: analysis.route.origin,
                destination: analysis.route.destination,
                referenceId: analysis.route.id,
                departureDate: targetDate,
                departureTime: targetTime,
                status: 'monitoring',
                monitoringEnabled: true,
                estimatedDurationMin: analysis.prediction.durationMin,
                reliabilityScore: analysis.summary.reliabilityScore,
              })
            }
            className="btn-secondary inline-flex h-9 w-full items-center justify-center gap-1.5 text-xs disabled:opacity-50"
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>Monitor route</span>
          </button>
        </div>
      </div>

      {loading && (
        <div className="mt-12 flex items-center justify-center gap-2 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Running weekday-parity historical analysis...</span>
        </div>
      )}

      {error && (
        <div className="card mt-6 border-rose-200 p-5 text-sm text-rose-700 dark:border-rose-900 dark:text-rose-300">
          {error}
        </div>
      )}

      {!loading && analysis && (
        <div className="mt-6 space-y-6">
          {/* KPI Strip */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="card p-4">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Predicted ({analysis.targetDayName} {analysis.targetTime})
              </p>
              <p className="font-mono-num mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                {formatDuration(analysis.prediction.durationMin)}
              </p>
              <div className="mt-1.5">
                <CongestionBadge level={analysis.prediction.congestionLevel} />
              </div>
            </div>

            <div className="card p-4">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Current conditions (demo)
              </p>
              <p className="font-mono-num mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                {formatDuration(analysis.currentConditions.durationMin)}
              </p>
              <p className="font-mono-num mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                {analysis.currentConditions.avgSpeedKmh} km/h · +{analysis.currentConditions.delayMin}m
              </p>
            </div>

            <div className="card p-4">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                7-day avg duration
              </p>
              <p className="font-mono-num mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                {formatDuration(analysis.summary.sevenDayAvgDurationMin)}
              </p>
              <p className="font-mono-num mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                Avg delay +{analysis.summary.sevenDayAvgDelayMin}m
              </p>
            </div>

            <div className="card p-4">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Peak congestion ({analysis.isWeekendTarget ? 'weekend' : 'weekday'})
              </p>
              <p className="font-mono-num mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {analysis.summary.peakCongestionPeriod}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                {analysis.weatherForecast.condition}
              </p>
            </div>

            <div className="card p-4">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Historical reliability
              </p>
              <div className="mt-2">
                <ReliabilityBadge
                  score={analysis.summary.reliabilityScore}
                  tier={analysis.summary.reliabilityTier}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {analysis.prediction.sampleCount} matched samples
              </p>
            </div>
          </div>

          {/* Parity Explanation Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/60 px-4 py-2.5 text-xs text-zinc-600 dark:text-zinc-300">
            <span>
              <strong>Weekday-parity logic active:</strong> {analysis.prediction.comparedGroup}.
              Monday and Sunday traffic curves are never pooled together.
            </span>
            <span className="font-mono-num text-[11px] text-zinc-500">
              {analysis.prediction.modelLabel}
            </span>
          </div>

          {/* Departure Windows Matrix */}
          <div className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Departure-time recommendation
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Click any window to recalculate predictions around that departure time.
                </p>
              </div>
              <DataBadge provenance="predicted" label="Predicted windows" />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-5">
              {analysis.departureWindows.map((w) => (
                <button
                  key={w.timeSlot}
                  onClick={() => setTargetTime(w.timeSlot)}
                  className={`rounded-xl border p-3.5 text-left transition-all ${
                    w.isSelected
                      ? 'border-blue-500 bg-blue-50/50 dark:border-blue-600 dark:bg-blue-950/30'
                      : w.isRecommended
                        ? 'border-emerald-300 bg-emerald-50/40 hover:border-emerald-400 dark:border-emerald-800 dark:bg-emerald-950/20'
                        : 'border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                      {w.label}
                    </span>
                    {w.isRecommended ? (
                      <span className="rounded bg-emerald-600/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Best
                      </span>
                    ) : w.isSelected ? (
                      <span className="rounded bg-blue-600/15 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-400">
                        Selected
                      </span>
                    ) : null}
                  </div>
                  <p className="font-mono-num mt-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                    {formatDuration(w.predictedDurationMin)}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono-num">
                      {w.deltaFromSelectedMin === 0
                        ? 'baseline'
                        : `${w.deltaFromSelectedMin > 0 ? '+' : ''}${w.deltaFromSelectedMin}m vs selected`}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* 7-day trend */}
            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Seven-day duration trend
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Observed historical durations near {targetTime}
                  </p>
                </div>
                <DataBadge provenance="demo" label="Historical" />
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analysis.sevenDayTrend}>
                    <defs>
                      <linearGradient id="durFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                      axisLine={false}
                      tickLine={false}
                      unit="m"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: 'var(--ink)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="durationMin"
                      name="Duration (min)"
                      stroke="#2563eb"
                      strokeWidth={2}
                      fill="url(#durFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Weekday vs Weekend */}
            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Weekday vs Weekend comparison
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Average travel time across daily time slots
                  </p>
                </div>
                <DataBadge provenance="demo" label="Mon–Fri vs Sat–Sun" />
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analysis.weekdayVsWeekend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="timeSlot"
                      tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                      axisLine={false}
                      tickLine={false}
                      unit="m"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: 'var(--ink)',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line
                      type="monotone"
                      dataKey="weekdayAvgMin"
                      name="Weekday avg (min)"
                      stroke="#2563eb"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="weekendAvgMin"
                      name="Weekend avg (min)"
                      stroke="#059669"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Map & Route Comparison */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card p-3 lg:col-span-7">
              <RouteMap
                height={360}
                polylines={[
                  {
                    id: analysis.route.id,
                    coordinates: analysis.route.coordinates,
                    color: '#2563eb',
                    weight: 4.5,
                    label: `${analysis.route.name} (selected)`,
                  },
                  ...analysis.alternativeRoutes.map((alt, i) => ({
                    id: alt.id,
                    coordinates: alt.coordinates,
                    color: i === 0 ? '#059669' : '#71717a',
                    weight: 3,
                    dashArray: '6 6',
                    label: alt.name,
                  })),
                ]}
                markers={[
                  {
                    id: 'o',
                    position: analysis.route.coordinates[0],
                    label: analysis.route.origin,
                    kind: 'origin',
                  },
                  {
                    id: 'd',
                    position: analysis.route.coordinates[analysis.route.coordinates.length - 1],
                    label: analysis.route.destination,
                    kind: 'destination',
                  },
                ]}
              />
            </div>

            <div className="card p-5 lg:col-span-5">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Compare corridor routes
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Select any route to switch active analytics & map highlight.
              </p>

              <div className="mt-4 space-y-2.5">
                {[analysis.route, ...analysis.alternativeRoutes].map((r) => {
                  const active = r.id === analysis.route.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => setSelectedRouteId(r.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-blue-500 bg-blue-50/40 dark:border-blue-600 dark:bg-blue-950/25'
                          : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {r.name}
                            </span>
                            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 capitalize dark:bg-zinc-800 dark:text-zinc-300">
                              {r.variant.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                            {r.highway} · {r.distanceKm} km · ₹{r.tollEstimateInr} toll
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono-num text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            {formatDuration(r.currentDurationMin)}
                          </p>
                          <CongestionBadge level={r.currentCongestion} />
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                        {r.surfaceNote}
                      </p>
                      {r.warnings[0] && (
                        <div className="mt-2 flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-400">
                          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                          <span>{r.warnings[0]}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
