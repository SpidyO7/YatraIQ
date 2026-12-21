import {
  AlertTriangle,
  ArrowRight,
  Clock,
  ExternalLink,
  GitBranch,
  Info,
  Loader2,
  ShieldAlert,
  TrainFront,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatDuration } from '../api/client';
import { DataBadge } from '../components/DataBadge';
import { EmptyState } from '../components/EmptyState';
import { RouteMap } from '../components/RouteMap';
import { ReliabilityBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { EmergencyAlternativeOption, EmergencySearchResponse, Station } from '../types';

export function EmergencyPage() {
  const { emergencySeed, navigate } = useApp();
  const [stations, setStations] = useState<Station[]>([]);
  const [originCode, setOriginCode] = useState(emergencySeed.originCode || 'GHY');
  const [destinationCode, setDestinationCode] = useState(emergencySeed.destinationCode || 'HWH');
  const [originalTrainNumber, setOriginalTrainNumber] = useState(
    emergencySeed.originalTrainNumber || '12346'
  );
  const [minTransferMinutes, setMinTransferMinutes] = useState(45);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EmergencySearchResponse | null>(null);
  const [selectedOption, setSelectedOption] = useState<EmergencyAlternativeOption | null>(null);

  useEffect(() => {
    api
      .getStations()
      .then((res) => setStations(res.stations))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    setOriginCode(emergencySeed.originCode || 'GHY');
    setDestinationCode(emergencySeed.destinationCode || 'HWH');
    setOriginalTrainNumber(emergencySeed.originalTrainNumber || '12346');
  }, [emergencySeed]);

  const runFinder = async (override?: {
    originCode?: string;
    destinationCode?: string;
    originalTrainNumber?: string;
  }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.findEmergencyAlternatives({
        originCode: override?.originCode ?? originCode,
        destinationCode: override?.destinationCode ?? destinationCode,
        originalTrainNumber: override?.originalTrainNumber ?? (originalTrainNumber || undefined),
        minTransferMinutes,
      });
      setResult(res);
      setSelectedOption(res.alternatives[0] || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate alternative routes.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runFinder({
      originCode: emergencySeed.originCode || 'GHY',
      destinationCode: emergencySeed.destinationCode || 'HWH',
      originalTrainNumber: emergencySeed.originalTrainNumber || '12346',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emergencySeed.originCode, emergencySeed.destinationCode, emergencySeed.originalTrainNumber]);

  const mapMarkers = selectedOption
    ? [
        {
          id: 'orig',
          position: {
            lat: selectedOption.legs[0].fromStation.lat,
            lng: selectedOption.legs[0].fromStation.lng,
          },
          label: selectedOption.legs[0].fromStation.code,
          sublabel: 'Start',
          kind: 'origin' as const,
        },
        ...(selectedOption.interchangeStation
          ? [
              {
                id: 'ix',
                position: {
                  lat: selectedOption.interchangeStation.lat,
                  lng: selectedOption.interchangeStation.lng,
                },
                label: selectedOption.interchangeStation.code,
                sublabel: `Transfer (${formatDuration(selectedOption.transferWaitMin)})`,
                kind: 'interchange' as const,
              },
            ]
          : []),
        {
          id: 'dest',
          position: {
            lat: selectedOption.legs[selectedOption.legs.length - 1].toStation.lat,
            lng: selectedOption.legs[selectedOption.legs.length - 1].toStation.lng,
          },
          label: selectedOption.legs[selectedOption.legs.length - 1].toStation.code,
          sublabel: 'Destination',
          kind: 'destination' as const,
        },
      ]
    : [];

  return (
    <div className="animate-in mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Signature Engine · Interchange Recovery</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Emergency Alternative Journey Finder
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            When your original train is delayed or disrupted, automatically identify interchange
            stations (A → C → B) and rank feasible onward services.
          </p>
        </div>
        {result && (
          <DataBadge provenance="demo" label="Demo timetable graph" timestamp={result.generatedAt} />
        )}
      </div>

      {/* Scenarios Bar */}
      <div className="card mt-6 p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Origin station (A)
            </label>
            <select
              value={originCode}
              onChange={(e) => setOriginCode(e.target.value)}
              className="input-base h-9 w-full px-2.5 text-xs"
            >
              {stations.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Destination station (B)
            </label>
            <select
              value={destinationCode}
              onChange={(e) => setDestinationCode(e.target.value)}
              className="input-base h-9 w-full px-2.5 text-xs"
            >
              {stations.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Disrupted train #
            </label>
            <input
              value={originalTrainNumber}
              onChange={(e) => setOriginalTrainNumber(e.target.value)}
              placeholder="e.g. 12346"
              className="input-base font-mono-num h-9 w-full px-3 text-xs"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Min transfer buffer
            </label>
            <select
              value={minTransferMinutes}
              onChange={(e) => setMinTransferMinutes(Number(e.target.value))}
              className="input-base h-9 w-full px-2.5 text-xs"
            >
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes (Recommended)</option>
              <option value={60}>60 minutes (Safe)</option>
              <option value={90}>90 minutes (Conservative)</option>
            </select>
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              onClick={() => void runFinder()}
              disabled={loading}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <GitBranch className="h-3.5 w-3.5" />}
              <span>{loading ? 'Scanning...' : 'FIND ALTERNATIVE'}</span>
            </button>
          </div>
        </div>

        {/* Preset emergency demos */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
          <span className="text-[11px] font-medium text-zinc-500">Demo scenarios:</span>
          {[
            { label: 'GHY → HWH (12346 disrupted)', originCode: 'GHY', destinationCode: 'HWH', originalTrainNumber: '12346' },
            { label: 'NDLS → HWH (12302 delayed)', originCode: 'NDLS', destinationCode: 'HWH', originalTrainNumber: '12302' },
            { label: 'MYS → MAS (12008 disrupted)', originCode: 'MYS', destinationCode: 'MAS', originalTrainNumber: '12008' },
            { label: 'MMCT → PUNE (12127)', originCode: 'MMCT', destinationCode: 'PUNE', originalTrainNumber: '12127' },
          ].map((sc) => (
            <button
              key={sc.label}
              onClick={() => {
                setOriginCode(sc.originCode);
                setDestinationCode(sc.destinationCode);
                setOriginalTrainNumber(sc.originalTrainNumber);
                void runFinder(sc);
              }}
              className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/70 px-2.5 py-1 text-[11px] font-medium text-zinc-600 hover:border-[var(--border-strong)] hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
            >
              {sc.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-6">
          <EmptyState icon={AlertTriangle} title="Search error" description={error} />
        </div>
      )}

      {result && (
        <div className="mt-6 space-y-5">
          {/* Disruption Warning Banner */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/25">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {result.originalTrain
                      ? `Original journey: ${result.originalTrain.trainNumber} ${result.originalTrain.trainName} (${originCode} → ${destinationCode})`
                      : `Searching recovery routes: ${originCode} → ${destinationCode}`}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {result.activeDisruptions.length > 0
                      ? result.activeDisruptions[0].passengerImpact
                      : 'No active sample disruption notice matched this train, showing direct and interchange fallback connections.'}
                  </p>
                  <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    Evaluated interchange junctions:{' '}
                    <span className="font-mono-num font-semibold text-zinc-700 dark:text-zinc-300">
                      {result.evaluatedInterchanges.length > 0
                        ? result.evaluatedInterchanges.join(', ')
                        : 'Direct corridor'}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={result.officialLinks.ntes}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary inline-flex h-8 items-center gap-1 px-2.5 text-[11px]"
                >
                  <span>Verify on NTES</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          {result.alternatives.length === 0 ? (
            <EmptyState
              icon={GitBranch}
              title="No feasible alternatives found"
              description="Try lowering the minimum transfer buffer or choosing another nearby junction station."
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Ranked List */}
              <div className="space-y-3 lg:col-span-7">
                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>
                    {result.alternatives.length} ranked alternatives (feasibility & duration)
                  </span>
                  <span>Click any card for leg-by-leg details</span>
                </div>

                {result.alternatives.map((opt) => {
                  const selected = selectedOption?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => setSelectedOption(opt)}
                      className={`card w-full p-4 text-left transition-all ${
                        selected
                          ? 'border-blue-500 ring-1 ring-blue-500/30 dark:border-blue-500'
                          : 'hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num flex h-6 w-6 items-center justify-center rounded-md bg-zinc-900 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                            {opt.rank}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                {opt.type === 'direct'
                                  ? `Direct: ${opt.legs[0].trainNumber} ${opt.legs[0].trainName}`
                                  : `Via ${opt.interchangeStation?.name} (${opt.interchangeStation?.code})`}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  opt.type === 'direct'
                                    ? 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-400'
                                    : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                }`}
                              >
                                {opt.type === 'direct' ? '0 transfers' : '1 interchange'}
                              </span>
                            </div>
                            <p className="font-mono-num mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                              {opt.legs.map((l) => `${l.trainNumber} (${l.fromStation.code}→${l.toStation.code})`).join('  +  ')}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="font-mono-num text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {formatDuration(opt.totalDurationMin)}
                          </p>
                          <p className="font-mono-num text-[11px] text-zinc-500">
                            {opt.extraTimeComparedToOriginalMin === 0
                              ? 'Comparable'
                              : opt.extraTimeComparedToOriginalMin > 0
                                ? `+${formatDuration(opt.extraTimeComparedToOriginalMin)} vs orig`
                                : `${formatDuration(Math.abs(opt.extraTimeComparedToOriginalMin))} faster`}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-2.5 text-[11px]">
                        <ReliabilityBadge
                          score={opt.feasibilityScore}
                          tier={
                            opt.feasibilityScore >= 80
                              ? 'Reliable'
                              : opt.feasibilityScore >= 60
                                ? 'Moderate'
                                : 'Volatile'
                          }
                        />
                        {opt.type === 'interchange' && (
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              opt.transferBufferStatus === 'comfortable'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            <Clock className="h-3 w-3" />
                            Wait {formatDuration(opt.transferWaitMin)} ({opt.transferBufferStatus})
                          </span>
                        )}
                        <span className="text-zinc-500 dark:text-zinc-400">
                          {opt.legs[0].indicativeAvailability}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Detail Panel + Map */}
              <div className="space-y-4 lg:col-span-5">
                {selectedOption && (
                  <div className="card sticky top-20 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          Option #{selectedOption.rank} details
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {selectedOption.type === 'direct'
                            ? 'Direct replacement train'
                            : `Interchange at ${selectedOption.interchangeStation?.name} (${selectedOption.interchangeStation?.code})`}
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedOption(null)}
                        className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                        aria-label="Close detail preview"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="p-3">
                      <RouteMap
                        height={240}
                        polylines={
                          selectedOption.mapCoordinates.length >= 2
                            ? [
                                {
                                  id: 'selected-alt',
                                  coordinates: selectedOption.mapCoordinates,
                                  color: selectedOption.type === 'direct' ? '#059669' : '#2563eb',
                                  weight: 4,
                                  label: `Option #${selectedOption.rank}`,
                                },
                              ]
                            : []
                        }
                        markers={mapMarkers}
                      />
                    </div>

                    <div className="space-y-3 px-4 pb-4">
                      {selectedOption.legs.map((leg, i) => (
                        <div key={`${leg.trainNumber}-${i}`} className="card-subtle p-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <TrainFront className="h-3.5 w-3.5 text-blue-600" />
                              <span className="font-mono-num text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                {leg.trainNumber}
                              </span>
                              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                {leg.trainName}
                              </span>
                            </div>
                            <button
                              onClick={() =>
                                navigate('railway', {
                                  railTab: 'performance',
                                  trainNumber: leg.trainNumber,
                                })
                              }
                              className="text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400"
                            >
                              7d log
                            </button>
                          </div>

                          <div className="font-mono-num mt-2 flex items-center justify-between text-xs text-zinc-800 dark:text-zinc-200">
                            <span>
                              {leg.fromStation.code} {leg.departureTime}
                            </span>
                            <span className="text-[11px] text-zinc-400">
                              {formatDuration(leg.durationMin)}
                            </span>
                            <span>
                              {leg.toStation.code} {leg.arrivalTime}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                            <span>
                              Rel: {leg.reliabilityScore}/100 · Avg delay {leg.avgDelayMin}m
                            </span>
                            <span>{leg.classes.join(', ')}</span>
                          </div>
                        </div>
                      ))}

                      {/* Ticket Eligibility Warning */}
                      <div className="flex items-start gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-[11px] leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                        <div>
                          <p className="font-medium text-zinc-800 dark:text-zinc-200">
                            Ticket eligibility & verification required
                          </p>
                          <p className="mt-0.5">{selectedOption.eligibilityWarning}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={selectedOption.bookingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-primary inline-flex h-9 flex-1 items-center justify-center gap-1.5 text-xs"
                        >
                          <span>Check live availability (IRCTC)</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <a
                          href={result.officialLinks.ntes}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary inline-flex h-9 items-center gap-1 px-3 text-xs"
                        >
                          <span>NTES</span>
                          <ArrowRight className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
