import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  ExternalLink,
  Loader2,
  Search,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, formatRelativeTime } from '../api/client';
import { DataBadge } from '../components/DataBadge';
import { EmptyState } from '../components/EmptyState';
import { ReliabilityBadge, SeverityBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { RailwayDisruption, Station, TrainPerformance, TrainSummary } from '../types';

export function RailwayPage() {
  const {
    railTab,
    setRailTab,
    selectedTrainNumber,
    setSelectedTrainNumber,
    navigate,
    saveTrip,
  } = useApp();

  const [query, setQuery] = useState('');
  const [originFilter, setOriginFilter] = useState('');
  const [destFilter, setDestFilter] = useState('');
  const [stations, setStations] = useState<Station[]>([]);
  const [trainList, setTrainList] = useState<TrainSummary[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [performance, setPerformance] = useState<TrainPerformance | null>(null);
  const [perfLoading, setPerfLoading] = useState(false);

  const [disruptions, setDisruptions] = useState<RailwayDisruption[]>([]);
  const [sevFilter, setSevFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');

  useEffect(() => {
    api
      .getStations()
      .then((res) => setStations(res.stations))
      .catch(() => undefined);
  }, []);

  const runTrainSearch = async () => {
    setSearchLoading(true);
    try {
      const res = await api.searchTrains({
        q: query || undefined,
        origin: originFilter || undefined,
        destination: destFilter || undefined,
      });
      setTrainList(res.trains);
    } finally {
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    void runTrainSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (railTab !== 'performance') return;
    setPerfLoading(true);
    api
      .getTrainPerformance(selectedTrainNumber)
      .then((res) => setPerformance(res))
      .catch(() => setPerformance(null))
      .finally(() => setPerfLoading(false));
  }, [railTab, selectedTrainNumber]);

  useEffect(() => {
    api
      .getDisruptions({
        severity: sevFilter !== 'all' ? sevFilter : undefined,
        category: catFilter !== 'all' ? catFilter : undefined,
      })
      .then((res) => setDisruptions(res.disruptions))
      .catch(() => undefined);
  }, [sevFilter, catFilter]);

  return (
    <div className="animate-in mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Railway Intelligence
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Analyse 7-day train punctuality, monitor railway disruptions, and launch emergency
            interchange routing.
          </p>
        </div>

        <button
          onClick={() =>
            navigate('emergency', {
              emergency: {
                originCode: performance?.train.originCode || 'GHY',
                destinationCode: performance?.train.destinationCode || 'HWH',
                originalTrainNumber: selectedTrainNumber,
              },
            })
          }
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
        >
          <ShieldAlert className="h-4 w-4" />
          <span>FIND ALTERNATIVE JOURNEY</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-1 border-b border-[var(--border)]">
        {[
          { id: 'search' as const, label: 'Train Search' },
          { id: 'performance' as const, label: '7-Day Performance' },
          { id: 'disruptions' as const, label: `Disruption Centre (${disruptions.length})` },
        ].map((tab) => {
          const active = railTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setRailTab(tab.id)}
              className={`relative px-4 py-2.5 text-xs font-medium transition-colors ${
                active
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              {tab.label}
              {active && (
                <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-blue-600 dark:bg-blue-500" />
              )}
            </button>
          );
        })}
      </div>

      {/* Honest Demo Banner */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50/80 px-4 py-2 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-400">
        <span>
          Running histories and operational notices shown below are <strong>demo sample records</strong> — never live NTES feeds. Always verify live train status before boarding.
        </span>
        <a
          href="https://enquiry.indianrail.gov.in/mntes/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          <span>Official NTES</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* TAB 1: SEARCH */}
      {railTab === 'search' && (
        <div className="mt-6 space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runTrainSearch();
            }}
            className="card grid gap-3 p-4 md:grid-cols-12"
          >
            <div className="md:col-span-5">
              <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Train number or name
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-zinc-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. 12346, Rajdhani, Vande Bharat"
                  className="input-base h-9 w-full pr-3 pl-8 text-sm"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Origin station
              </label>
              <select
                value={originFilter}
                onChange={(e) => setOriginFilter(e.target.value)}
                className="input-base h-9 w-full px-2.5 text-xs"
              >
                <option value="">Any station</option>
                {stations.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.city}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Destination station
              </label>
              <select
                value={destFilter}
                onChange={(e) => setDestFilter(e.target.value)}
                className="input-base h-9 w-full px-2.5 text-xs"
              >
                <option value="">Any station</option>
                {stations.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.city}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end md:col-span-2">
              <button type="submit" className="btn-primary h-9 w-full text-xs">
                Search trains
              </button>
            </div>
          </form>

          {searchLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-zinc-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading trains...
            </div>
          ) : trainList.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No trains matched your filters"
              description="Try clearing station filters or searching by train number (e.g. 12346, 12302, 22302)."
            />
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    <tr>
                      <th className="px-4 py-3">Train</th>
                      <th className="px-4 py-3">Corridor</th>
                      <th className="px-4 py-3">Avg delay</th>
                      <th className="px-4 py-3">OTP (≤15m)</th>
                      <th className="px-4 py-3">Reliability</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {trainList.map((item) => (
                      <tr
                        key={item.train.trainNumber}
                        className="transition-colors hover:bg-[var(--surface-muted)]/40"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num rounded bg-zinc-100 px-1.5 py-0.5 font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                              {item.train.trainNumber}
                            </span>
                            <div>
                              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                                {item.train.trainName}
                              </p>
                              <p className="text-[11px] text-zinc-500">{item.train.trainType}</p>
                            </div>
                          </div>
                          {item.activeDisruptions.length > 0 && (
                            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                              <AlertTriangle className="h-3 w-3" /> Advisory active
                            </span>
                          )}
                        </td>
                        <td className="font-mono-num px-4 py-3 text-zinc-700 dark:text-zinc-300">
                          {item.train.originCode} → {item.train.destinationCode}
                          <span className="ml-2 text-[11px] text-zinc-400">
                            {item.train.totalDistanceKm} km
                          </span>
                        </td>
                        <td className="font-mono-num px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                          {item.metrics.avgDelayMin}m
                        </td>
                        <td className="font-mono-num px-4 py-3 text-zinc-700 dark:text-zinc-300">
                          {item.metrics.otpPct}%
                        </td>
                        <td className="px-4 py-3">
                          <ReliabilityBadge
                            score={item.metrics.reliabilityScore}
                            tier={item.metrics.reliabilityTier}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => {
                                setSelectedTrainNumber(item.train.trainNumber);
                                setRailTab('performance');
                              }}
                              className="btn-secondary h-7 px-2.5 text-[11px]"
                            >
                              Performance
                            </button>
                            {item.activeDisruptions.length > 0 && (
                              <button
                                onClick={() =>
                                  navigate('emergency', {
                                    emergency: {
                                      originCode: item.train.originCode,
                                      destinationCode: item.train.destinationCode,
                                      originalTrainNumber: item.train.trainNumber,
                                    },
                                  })
                                }
                                className="inline-flex h-7 items-center gap-1 rounded-md bg-rose-600 px-2.5 text-[11px] font-medium text-white hover:bg-rose-700"
                              >
                                Alternatives
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 7-DAY PERFORMANCE */}
      {railTab === 'performance' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Select train:
            </label>
            <select
              value={selectedTrainNumber}
              onChange={(e) => setSelectedTrainNumber(e.target.value)}
              className="input-base h-9 min-w-[260px] px-3 text-xs"
            >
              {trainList.map((t) => (
                <option key={t.train.trainNumber} value={t.train.trainNumber}>
                  {t.train.trainNumber} — {t.train.trainName} ({t.train.originCode}→
                  {t.train.destinationCode})
                </option>
              ))}
            </select>
            {performance && (
              <DataBadge provenance="demo" label="7-day sample log" timestamp={performance.meta.lastUpdated} />
            )}
          </div>

          {perfLoading && (
            <div className="flex items-center justify-center py-12 text-sm text-zinc-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading 7-day history...
            </div>
          )}

          {!perfLoading && performance && (
            <>
              {/* Active disruption warning */}
              {performance.activeDisruptions.length > 0 && (
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50/70 p-4 sm:flex-row sm:items-center dark:border-rose-900/70 dark:bg-rose-950/30">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                    <div>
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {performance.activeDisruptions[0].title}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-700 dark:text-zinc-300">
                        {performance.activeDisruptions[0].passengerImpact}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      navigate('emergency', {
                        emergency: {
                          originCode: performance.train.originCode,
                          destinationCode: performance.train.destinationCode,
                          originalTrainNumber: performance.train.trainNumber,
                        },
                      })
                    }
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    <span>FIND ALTERNATIVE JOURNEY</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* KPI Strip */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="card p-4">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Reliability score</p>
                  <div className="mt-2">
                    <ReliabilityBadge
                      score={performance.metrics.reliabilityScore}
                      tier={performance.metrics.reliabilityTier}
                    />
                  </div>
                </div>
                <div className="card p-4">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Average delay</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                    {performance.metrics.avgDelayMin}m
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-zinc-500">
                    {performance.metrics.trendDirection === 'improving' ? (
                      <>
                        <TrendingDown className="h-3 w-3 text-emerald-500" /> Improving
                      </>
                    ) : performance.metrics.trendDirection === 'worsening' ? (
                      <>
                        <TrendingUp className="h-3 w-3 text-rose-500" /> Rising delays
                      </>
                    ) : (
                      'Stable trend'
                    )}
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Max delay (7d)</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                    {performance.metrics.maxDelayMin}m
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">On-time (≤15m)</p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                    {performance.metrics.otpPct}%
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Cancellations / Diversions
                  </p>
                  <p className="font-mono-num mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                    {performance.metrics.cancellations} / {performance.metrics.diversions}
                  </p>
                </div>
              </div>

              {/* Delay Chart */}
              <div className="card p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      7-day arrival delay history · {performance.train.trainNumber}{' '}
                      {performance.train.trainName}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Dashed line marks the 15-minute on-time performance threshold.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        saveTrip({
                          tripType: 'saved_train',
                          title: `${performance.train.trainNumber} ${performance.train.trainName}`,
                          origin: performance.train.originCode,
                          destination: performance.train.destinationCode,
                          referenceId: performance.train.trainNumber,
                          status: performance.activeDisruptions.length ? 'disrupted' : 'upcoming',
                          monitoringEnabled: true,
                          reliabilityScore: performance.metrics.reliabilityScore,
                        })
                      }
                      className="btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-xs"
                    >
                      <Bookmark className="h-3.5 w-3.5" /> Save train
                    </button>
                    <a
                      href={performance.bookingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary inline-flex h-8 items-center gap-1 px-3 text-xs"
                    >
                      <span>IRCTC</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={performance.history}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(d: string) => d.slice(5)}
                        tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        unit="m"
                        tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                        axisLine={false}
                        tickLine={false}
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
                      <ReferenceLine y={15} stroke="#059669" strokeDasharray="4 4" />
                      <Bar dataKey="delayMin" name="Delay (min)" radius={[6, 6, 0, 0]}>
                        {performance.history.map((entry) => (
                          <Cell
                            key={entry.date}
                            fill={
                              entry.cancelled
                                ? '#dc2626'
                                : entry.delayMin <= 15
                                  ? '#059669'
                                  : entry.delayMin <= 45
                                    ? '#d97706'
                                    : '#dc2626'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* History Table */}
              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60 text-[11px] font-medium text-zinc-500">
                      <tr>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Sched / Actual Dep</th>
                        <th className="px-4 py-2.5">Sched / Actual Arr</th>
                        <th className="px-4 py-2.5">Delay</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {performance.history.map((row) => (
                        <tr key={row.date}>
                          <td className="font-mono-num px-4 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">
                            {row.date} <span className="text-zinc-400">({row.dayName})</span>
                          </td>
                          <td className="font-mono-num px-4 py-2.5 text-zinc-600 dark:text-zinc-300">
                            {row.scheduledDeparture} / {row.actualDeparture}
                          </td>
                          <td className="font-mono-num px-4 py-2.5 text-zinc-600 dark:text-zinc-300">
                            {row.scheduledArrival} / {row.actualArrival}
                          </td>
                          <td className="font-mono-num px-4 py-2.5 font-semibold text-zinc-900 dark:text-zinc-100">
                            {row.cancelled ? '—' : `${row.delayMin}m`}
                          </td>
                          <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-400">
                            {row.cancelled ? (
                              <span className="font-medium text-rose-600 dark:text-rose-400">
                                Cancelled
                              </span>
                            ) : row.diverted ? (
                              <span className="font-medium text-amber-600 dark:text-amber-400">
                                Diverted
                              </span>
                            ) : (
                              row.statusNote
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: DISRUPTION CENTRE */}
      {railTab === 'disruptions' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={sevFilter}
              onChange={(e) => setSevFilter(e.target.value)}
              className="input-base h-8 px-2.5 text-xs"
            >
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High impact</option>
              <option value="moderate">Moderate</option>
              <option value="low">Low impact</option>
            </select>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="input-base h-8 px-2.5 text-xs"
            >
              <option value="all">All categories</option>
              <option value="engineering_block">Engineering block</option>
              <option value="track_maintenance">Track maintenance</option>
              <option value="single_line_working">Single-line working</option>
              <option value="route_diversion">Route diversion</option>
              <option value="station_operational">Station operational</option>
            </select>
          </div>

          {disruptions.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No matching disruptions"
              description="Adjust severity or category filters to view other demo notices."
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {disruptions.map((d) => (
                <div key={d.id} className="card flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={d.severity} />
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 capitalize dark:bg-zinc-800 dark:text-zinc-300">
                          {d.category.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {d.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        Section: {d.affectedSection}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {d.passengerImpact}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-zinc-500">Affected trains:</span>
                    {d.affectedTrains.map((num) => (
                      <button
                        key={num}
                        onClick={() => {
                          setSelectedTrainNumber(num);
                          setRailTab('performance');
                        }}
                        className="font-mono-num rounded border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[11px] font-semibold text-zinc-800 hover:border-blue-400 dark:text-zinc-200"
                      >
                        {num}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span>
                      {d.sourceName} · Updated {formatRelativeTime(d.lastUpdated)}
                    </span>
                    <button
                      onClick={() =>
                        navigate('emergency', {
                          emergency: {
                            originCode:
                              d.affectedTrains[0] === '12346'
                                ? 'GHY'
                                : d.affectedTrains[0] === '12302'
                                  ? 'NDLS'
                                  : d.affectedStations[0] || 'GHY',
                            destinationCode: 'HWH',
                            originalTrainNumber: d.affectedTrains[0],
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400"
                    >
                      <span>FIND ALTERNATIVE JOURNEY</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
