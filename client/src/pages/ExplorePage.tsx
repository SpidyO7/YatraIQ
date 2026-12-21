import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Calendar,
  Car,
  Clock,
  Loader2,
  MapPin,
  Search,
  TrainFront,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatDuration } from '../api/client';
import { DataBadge } from '../components/DataBadge';
import { EmptyState } from '../components/EmptyState';
import { RouteMap } from '../components/RouteMap';
import { CongestionBadge, ReliabilityBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import type { Station, TrafficAnalysis, TrainSummary } from '../types';

const TODAY_ISO = new Date().toISOString().slice(0, 10);

const QUICK_EXAMPLES = [
  { label: 'Guwahati → Shillong · 6:30 PM', mode: 'road' as const, origin: 'Guwahati', destination: 'Shillong', time: '18:30' },
  { label: 'Delhi → Jaipur · 6:30 PM', mode: 'road' as const, origin: 'Delhi', destination: 'Jaipur', time: '18:30' },
  { label: 'Bengaluru → Mysuru · 8:30 AM', mode: 'road' as const, origin: 'Bengaluru', destination: 'Mysuru', time: '08:30' },
  { label: 'GHY → HWH (Train)', mode: 'train' as const, origin: 'GHY', destination: 'HWH', time: '12:20' },
  { label: 'NDLS → HWH (Train)', mode: 'train' as const, origin: 'NDLS', destination: 'HWH', time: '16:50' },
];

export function ExplorePage() {
  const { navigate, saveTrip, notify } = useApp();
  const [mode, setMode] = useState<'road' | 'train'>('road');
  const [origin, setOrigin] = useState('Guwahati');
  const [destination, setDestination] = useState('Shillong');
  const [departureDate, setDepartureDate] = useState(TODAY_ISO);
  const [departureTime, setDepartureTime] = useState('18:30');
  const [preference, setPreference] = useState<'fastest' | 'reliable' | 'least_congested' | 'low_toll'>('fastest');

  const [roadCities, setRoadCities] = useState<string[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roadResult, setRoadResult] = useState<TrafficAnalysis | null>(null);
  const [trainResult, setTrainResult] = useState<{
    originStation: Station | null;
    destinationStation: Station | null;
    departureDate: string;
    trains: TrainSummary[];
    meta: { source: string; isDemo: boolean; lastUpdated: string; disclaimer?: string };
  } | null>(null);

  useEffect(() => {
    api
      .getLocations()
      .then((res) => {
        setRoadCities(res.roadCities.map((c) => c.name));
        setStations(res.stations);
      })
      .catch(() => undefined);
  }, []);

  const runSearch = async (override?: {
    mode?: 'road' | 'train';
    origin?: string;
    destination?: string;
    time?: string;
  }) => {
    const m = override?.mode ?? mode;
    const o = override?.origin ?? origin;
    const d = override?.destination ?? destination;
    const t = override?.time ?? departureTime;

    if (!o.trim() || !d.trim()) {
      setError('Please enter both an origin and destination.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.planJourney({
        mode: m,
        origin: o,
        destination: d,
        departureDate,
        departureTime: t,
        preference,
      });
      if (res.mode === 'road' && res.roadAnalysis) {
        setRoadResult(res.roadAnalysis);
        setTrainResult(null);
      } else if (res.mode === 'train' && res.trainResults) {
        setTrainResult(res.trainResults);
        setRoadResult(null);
      }
    } catch (err) {
      setRoadResult(null);
      setTrainResult(null);
      setError(err instanceof Error ? err.message : 'Unable to plan journey right now.');
    } finally {
      setLoading(false);
    }
  };

  // Run initial Guwahati -> Shillong 6:30 PM search so the dashboard feels alive immediately
  useEffect(() => {
    void runSearch({ mode: 'road', origin: 'Guwahati', destination: 'Shillong', time: '18:30' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleModeSwitch = (next: 'road' | 'train') => {
    setMode(next);
    setError(null);
    if (next === 'train' && roadCities.includes(origin)) {
      setOrigin('GHY');
      setDestination('HWH');
    } else if (next === 'road' && origin.length <= 4) {
      setOrigin('Guwahati');
      setDestination('Shillong');
    }
  };

  const handleSaveRoadTrip = async () => {
    if (!roadResult) return;
    await saveTrip({
      tripType: 'road',
      title: `${roadResult.route.origin} → ${roadResult.route.destination} (${roadResult.route.highway})`,
      origin: roadResult.route.origin,
      destination: roadResult.route.destination,
      referenceId: roadResult.route.id,
      departureDate: roadResult.targetDate,
      departureTime: roadResult.targetTime,
      status: 'monitoring',
      monitoringEnabled: true,
      estimatedDurationMin: roadResult.prediction.durationMin,
      reliabilityScore: roadResult.summary.reliabilityScore,
      notes: `Predicted ${formatDuration(roadResult.prediction.durationMin)} at ${roadResult.targetTime}.`,
    });
  };

  const handleSaveTrainTrip = async (item: TrainSummary) => {
    try {
      await saveTrip({
        tripType: 'train',
        title: `${item.train.trainNumber} ${item.train.trainName}`,
        origin: trainResult?.originStation?.code || origin,
        destination: trainResult?.destinationStation?.code || destination,
        referenceId: item.train.trainNumber,
        departureDate,
        status: item.activeDisruptions.length ? 'disrupted' : 'monitoring',
        monitoringEnabled: true,
        reliabilityScore: item.metrics.reliabilityScore,
      });
    } catch {
      notify('Could not save train journey.', 'error');
    }
  };

  const railMapMarkers =
    trainResult && trainResult.originStation && trainResult.destinationStation
      ? [
          {
            id: trainResult.originStation.code,
            position: { lat: trainResult.originStation.lat, lng: trainResult.originStation.lng },
            label: trainResult.originStation.code,
            sublabel: trainResult.originStation.city,
            kind: 'origin' as const,
          },
          {
            id: trainResult.destinationStation.code,
            position: {
              lat: trainResult.destinationStation.lat,
              lng: trainResult.destinationStation.lng,
            },
            label: trainResult.destinationStation.code,
            sublabel: trainResult.destinationStation.city,
            kind: 'destination' as const,
          },
        ]
      : [];

  return (
    <div className="animate-in mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Explore
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Plan road or rail journeys with predicted departure-time conditions, reliability, and
            fallback routes.
          </p>
        </div>
        <DataBadge provenance="demo" label="Demo dataset active" timestamp={new Date().toISOString()} />
      </div>

      {/* Search Planner Card */}
      <div className="card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Mode Control */}
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-0.5">
            <button
              onClick={() => handleModeSwitch('road')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-all ${
                mode === 'road'
                  ? 'bg-[var(--surface)] text-zinc-900 shadow-xs dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Car className="h-3.5 w-3.5" />
              <span>Road</span>
            </button>
            <button
              onClick={() => handleModeSwitch('train')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-all ${
                mode === 'train'
                  ? 'bg-[var(--surface)] text-zinc-900 shadow-xs dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <TrainFront className="h-3.5 w-3.5" />
              <span>Train</span>
            </button>
          </div>

          <select
            value={preference}
            onChange={(e) => setPreference(e.target.value as typeof preference)}
            className="input-base h-8 px-2.5 text-xs"
            aria-label="Route preference"
          >
            <option value="fastest">Preference: Fastest</option>
            <option value="reliable">Preference: Most reliable</option>
            {mode === 'road' && (
              <>
                <option value="least_congested">Preference: Least congested</option>
                <option value="low_toll">Preference: Lowest toll</option>
              </>
            )}
          </select>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch();
          }}
          className="grid gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Origin
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-zinc-400" />
              <input
                list={mode === 'road' ? 'road-cities' : 'rail-stations'}
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder={mode === 'road' ? 'Guwahati' : 'GHY'}
                className="input-base h-9 w-full pr-3 pl-8 text-sm"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Destination
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-zinc-400" />
              <input
                list={mode === 'road' ? 'road-cities' : 'rail-stations'}
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={mode === 'road' ? 'Shillong' : 'HWH'}
                className="input-base h-9 w-full pr-3 pl-8 text-sm"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Departure date
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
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
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="input-base font-mono-num h-9 w-full pr-2 pl-8 text-xs"
              />
            </div>
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary inline-flex h-9 w-full items-center justify-center gap-2 text-sm disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span>{loading ? 'Analyzing...' : 'Search'}</span>
            </button>
          </div>
        </form>

        <datalist id="road-cities">
          {roadCities.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <datalist id="rail-stations">
          {stations.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name} ({s.city})
            </option>
          ))}
        </datalist>

        {/* Quick Examples */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Try:</span>
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              onClick={() => {
                setMode(ex.mode);
                setOrigin(ex.origin);
                setDestination(ex.destination);
                setDepartureTime(ex.time);
                void runSearch({ mode: ex.mode, origin: ex.origin, destination: ex.destination, time: ex.time });
              }}
              className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/70 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:border-[var(--border-strong)] hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="mt-6">
          <EmptyState
            icon={AlertTriangle}
            title="No matching corridor found"
            description={error}
          />
        </div>
      )}

      {/* Road Results Overview */}
      {!error && roadResult && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {roadResult.route.origin} → {roadResult.route.destination}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {roadResult.route.name} · {roadResult.route.distanceKm} km · {roadResult.route.region}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSaveRoadTrip}
                    className="btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-xs"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>Save journey</span>
                  </button>
                  <button
                    onClick={() => navigate('traffic', { routeId: roadResult.route.id })}
                    className="btn-primary inline-flex h-8 items-center gap-1.5 px-3 text-xs"
                  >
                    <span>Full traffic analytics</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-3">
                <RouteMap
                  height={330}
                  polylines={[
                    {
                      id: roadResult.route.id,
                      coordinates: roadResult.route.coordinates,
                      color: '#2563eb',
                      weight: 4.5,
                      label: `${roadResult.route.name} (${formatDuration(roadResult.prediction.durationMin)})`,
                    },
                    ...roadResult.alternativeRoutes.map((alt, idx) => ({
                      id: alt.id,
                      coordinates: alt.coordinates,
                      color: idx === 0 ? '#059669' : '#71717a',
                      weight: 3,
                      dashArray: '6 6',
                      opacity: 0.8,
                      label: `${alt.name} · ${alt.distanceKm} km`,
                    })),
                  ]}
                  markers={[
                    {
                      id: 'orig',
                      position: roadResult.route.coordinates[0],
                      label: roadResult.route.origin,
                      kind: 'origin',
                    },
                    {
                      id: 'dest',
                      position: roadResult.route.coordinates[roadResult.route.coordinates.length - 1],
                      label: roadResult.route.destination,
                      kind: 'destination',
                    },
                  ]}
                />
              </div>
            </div>

            {/* Warnings */}
            {roadResult.route.warnings.length > 0 && (
              <div className="card p-4">
                <h3 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
                  Route advisories & weather
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {roadResult.route.warnings.map((w) => (
                    <li
                      key={w}
                      className="flex items-start gap-2 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300"
                    >
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span>{w}</span>
                    </li>
                  ))}
                  <li className="text-xs text-zinc-500 dark:text-zinc-400">
                    Weather note (demo): {roadResult.weatherForecast.condition} ·{' '}
                    {roadResult.weatherForecast.temperatureC}°C ·{' '}
                    {roadResult.weatherForecast.visibilityNote}
                  </li>
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-5">
            {/* Current vs Predicted */}
            <div className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Predicted for {roadResult.targetDayName} {roadResult.targetTime}
                </span>
                <DataBadge provenance="predicted" label={`${roadResult.prediction.confidencePct}% confidence`} />
              </div>

              <div className="mt-3 flex items-baseline gap-3">
                <span className="font-mono-num text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {formatDuration(roadResult.prediction.durationMin)}
                </span>
                <span className="font-mono-num text-xs font-medium text-amber-600 dark:text-amber-400">
                  +{roadResult.prediction.delayMin} min vs free-flow
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <CongestionBadge level={roadResult.prediction.congestionLevel} />
                <ReliabilityBadge
                  score={roadResult.summary.reliabilityScore}
                  tier={roadResult.summary.reliabilityTier}
                />
              </div>

              <p className="mt-3 border-t border-[var(--border)] pt-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                Compared against: {roadResult.prediction.comparedGroup} ({roadResult.prediction.sampleCount} samples)
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="card-subtle p-3">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Current (demo)</span>
                  <p className="font-mono-num mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatDuration(roadResult.currentConditions.durationMin)}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {roadResult.currentConditions.avgSpeedKmh} km/h avg
                  </p>
                </div>
                <div className="card-subtle p-3">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Peak window</span>
                  <p className="font-mono-num mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {roadResult.summary.peakCongestionPeriod}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Est. toll ₹{roadResult.route.tollEstimateInr}
                  </p>
                </div>
              </div>
            </div>

            {/* Departure Windows Snapshot */}
            <div className="card p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Nearby departure windows
                </h3>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Same day parity</span>
              </div>
              <div className="space-y-1.5">
                {roadResult.departureWindows.map((w) => (
                  <div
                    key={w.timeSlot}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                      w.isSelected
                        ? 'border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/30'
                        : w.isRecommended
                          ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                          : 'border-[var(--border)]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-semibold text-zinc-900 dark:text-zinc-100">
                        {w.label}
                      </span>
                      {w.isRecommended && (
                        <span className="rounded bg-emerald-600/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                          Best
                        </span>
                      )}
                      {w.isSelected && (
                        <span className="rounded bg-blue-600/10 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 dark:text-blue-400">
                          Selected
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-zinc-500 dark:text-zinc-400">
                        {w.deltaFromSelectedMin === 0
                          ? '—'
                          : `${w.deltaFromSelectedMin > 0 ? '+' : ''}${w.deltaFromSelectedMin}m`}
                      </span>
                      <span className="font-mono-num font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatDuration(w.predictedDurationMin)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Alternative Routes */}
            <div className="card p-4">
              <h3 className="mb-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Alternative routes
              </h3>
              <div className="space-y-2">
                {roadResult.alternativeRoutes.map((alt) => (
                  <button
                    key={alt.id}
                    onClick={() => navigate('traffic', { routeId: alt.id })}
                    className="flex w-full items-center justify-between rounded-lg border border-[var(--border)] p-3 text-left transition-colors hover:bg-[var(--surface-muted)]"
                  >
                    <div>
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {alt.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                        {alt.highway} · {alt.distanceKm} km · ₹{alt.tollEstimateInr} toll
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono-num text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatDuration(alt.currentDurationMin)}
                      </p>
                      <CongestionBadge level={alt.currentCongestion} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Train Results Overview */}
      {!error && trainResult && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {trainResult.trains.length} trains on{' '}
                {trainResult.originStation?.code || origin} →{' '}
                {trainResult.destinationStation?.code || destination}
              </h2>
              <DataBadge provenance="demo" timestamp={trainResult.meta.lastUpdated} />
            </div>

            {trainResult.trains.map((item) => {
              const fromStop = item.train.stops.find(
                (s) => s.stationCode === (trainResult.originStation?.code || origin.toUpperCase())
              );
              const toStop = item.train.stops.find(
                (s) =>
                  s.stationCode ===
                  (trainResult.destinationStation?.code || destination.toUpperCase())
              );
              const hasDisruption = item.activeDisruptions.length > 0;

              return (
                <div key={item.train.trainNumber} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                          {item.train.trainNumber}
                        </span>
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {item.train.trainName}
                        </h3>
                        <span className="text-[11px] text-zinc-500">{item.train.trainType}</span>
                      </div>
                      <p className="font-mono-num mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                        {fromStop?.stationCode} {fromStop?.departure || fromStop?.arrival} →{' '}
                        {toStop?.stationCode} {toStop?.arrival || toStop?.departure} · Avg delay{' '}
                        {item.metrics.avgDelayMin}m · OTP {item.metrics.otpPct}%
                      </p>
                    </div>
                    <ReliabilityBadge
                      score={item.metrics.reliabilityScore}
                      tier={item.metrics.reliabilityTier}
                    />
                  </div>

                  {hasDisruption && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{item.activeDisruptions[0].title}</span>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                    <button
                      onClick={() =>
                        navigate('railway', {
                          railTab: 'performance',
                          trainNumber: item.train.trainNumber,
                        })
                      }
                      className="btn-secondary h-8 px-3 text-xs"
                    >
                      7-day performance
                    </button>
                    <button
                      onClick={() => handleSaveTrainTrip(item)}
                      className="btn-secondary inline-flex h-8 items-center gap-1.5 px-3 text-xs"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      Save
                    </button>
                    {hasDisruption && (
                      <button
                        onClick={() =>
                          navigate('emergency', {
                            emergency: {
                              originCode: trainResult.originStation?.code || origin.toUpperCase(),
                              destinationCode:
                                trainResult.destinationStation?.code || destination.toUpperCase(),
                              originalTrainNumber: item.train.trainNumber,
                            },
                          })
                        }
                        className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-medium text-white transition-colors hover:bg-rose-700"
                      >
                        <span>FIND ALTERNATIVE JOURNEY</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <div className="card p-3">
              <p className="mb-2 px-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Corridor overview
              </p>
              <RouteMap
                height={340}
                polylines={
                  railMapMarkers.length === 2
                    ? [
                        {
                          id: 'rail-line',
                          coordinates: railMapMarkers.map((m) => m.position),
                          color: '#2563eb',
                          weight: 3.5,
                          dashArray: '5 5',
                        },
                      ]
                    : []
                }
                markers={railMapMarkers}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
