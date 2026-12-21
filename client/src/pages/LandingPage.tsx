import {
  Activity,
  AlertTriangle,
  ArrowRight,
  GitBranch,
  MapPin,
  ShieldCheck,
  TrainFront,
} from 'lucide-react';
import { RouteMap } from '../components/RouteMap';
import { useApp } from '../context/AppContext';

const PREVIEW_PRIMARY = [
  { lat: 26.1445, lng: 91.7362 },
  { lat: 26.1032, lng: 91.8350 },
  { lat: 25.9985, lng: 91.8620 },
  { lat: 25.9012, lng: 91.8830 },
  { lat: 25.7640, lng: 91.9012 },
  { lat: 25.6751, lng: 91.9001 },
  { lat: 25.5788, lng: 91.8933 },
];

const PREVIEW_BYPASS = [
  { lat: 26.1445, lng: 91.7362 },
  { lat: 26.1032, lng: 91.8350 },
  { lat: 25.9985, lng: 91.8620 },
  { lat: 25.9012, lng: 91.8830 },
  { lat: 25.7890, lng: 91.9460 },
  { lat: 25.7025, lng: 91.9765 },
  { lat: 25.6220, lng: 91.9480 },
  { lat: 25.5788, lng: 91.8933 },
];

export function LandingPage() {
  const { navigate } = useApp();

  return (
    <div className="animate-in">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-16 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              <span>Travel Intelligence for India · Demo Preview</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-5xl sm:leading-[1.1] dark:text-zinc-50">
              Travel smarter. Stay one step ahead.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              Understand traffic before you leave, track railway disruptions and find alternative
              journeys when plans change.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={() => navigate('explore')}
                className="btn-primary inline-flex h-10 items-center gap-2 px-5 text-sm"
              >
                <span>Plan your journey</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => navigate('traffic', { routeId: 'ghy-shl-nh6' })}
                className="btn-secondary inline-flex h-10 items-center gap-2 px-5 text-sm"
              >
                <span>Explore intelligence</span>
              </button>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-[var(--border)] pt-6">
              <div>
                <p className="font-mono-num text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  7-day parity
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Weekday vs weekend traffic modeling
                </p>
              </div>
              <div>
                <p className="font-mono-num text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  A → C → B
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Interchange fallback engine
                </p>
              </div>
              <div>
                <p className="font-mono-num text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Source-tagged
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Demo vs live timestamps
                </p>
              </div>
            </div>
          </div>

          {/* Real Product Preview */}
          <div className="lg:col-span-6">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  <MapPin className="h-3.5 w-3.5 text-blue-600" />
                  <span>Guwahati → Shillong</span>
                  <span className="font-mono-num text-zinc-400">· 18:30 departure preview</span>
                </div>
                <span className="rounded border border-dashed border-zinc-300 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
                  Sample preview
                </span>
              </div>

              <div className="p-3">
                <RouteMap
                  height={250}
                  polylines={[
                    {
                      id: 'nh6',
                      coordinates: PREVIEW_PRIMARY,
                      color: '#2563eb',
                      weight: 4,
                      label: 'NH6 via Nongpoh · 98 km',
                    },
                    {
                      id: 'umroi',
                      coordinates: PREVIEW_BYPASS,
                      color: '#059669',
                      weight: 3,
                      dashArray: '6 6',
                      label: 'Umroi Bypass · Least congested',
                    },
                  ]}
                  markers={[
                    { id: 'ghy', position: { lat: 26.1445, lng: 91.7362 }, label: 'Guwahati', kind: 'origin' },
                    { id: 'shl', position: { lat: 25.5788, lng: 91.8933 }, label: 'Shillong', kind: 'destination' },
                  ]}
                />

                {/* Departure windows mini-strip */}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[
                    { time: '5:30 PM', dur: '2h 44m', note: 'Recommended', active: false, good: true },
                    { time: '6:30 PM', dur: '3h 14m', note: 'Peak outbound', active: true, good: false },
                    { time: '7:30 PM', dur: '2h 49m', note: 'Easing', active: false, good: false },
                  ].map((w) => (
                    <div
                      key={w.time}
                      className={`rounded-lg border px-3 py-2 ${
                        w.active
                          ? 'border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/30'
                          : 'border-[var(--border)] bg-[var(--surface-muted)]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                          {w.time}
                        </span>
                        {w.good && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        )}
                      </div>
                      <p className="font-mono-num mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {w.dur}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{w.note}</p>
                    </div>
                  ))}
                </div>

                {/* Emergency Alternative Mini-Preview */}
                <button
                  onClick={() =>
                    navigate('emergency', {
                      emergency: { originCode: 'GHY', destinationCode: 'HWH', originalTrainNumber: '12346' },
                    })
                  }
                  className="mt-3 flex w-full items-center justify-between rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2.5 text-left transition-colors hover:bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/25 dark:hover:bg-amber-950/40"
                >
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div>
                      <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        12346 Saraighat Exp · Sample NBQ–NJP advisory
                      </p>
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                        Evaluate NJP interchange → 22302 Vande Bharat
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Intelligence Pillars */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]/50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
              Built for real journey decisions, before and during travel.
            </h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              Four tightly integrated modules designed around transparency, historical context, and
              actionable fallbacks.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Activity,
                title: 'Predictive Road Traffic',
                desc: 'Forecast congestion at your actual departure time using comparable weekdays vs weekends and 7-day rolling trends.',
                cta: 'Open Traffic Intelligence',
                action: () => navigate('traffic', { routeId: 'ghy-shl-nh6' }),
              },
              {
                icon: TrainFront,
                title: 'Railway Reliability',
                desc: 'Evaluate 7-day delay profiles, OTP percentage, cancellations, and reliability tiers before you book or depart.',
                cta: 'Inspect train history',
                action: () => navigate('railway', { railTab: 'performance', trainNumber: '12346' }),
              },
              {
                icon: ShieldCheck,
                title: 'Disruption Monitoring',
                desc: 'Track engineering blocks, single-line working, and diversions with explicit source attribution and timestamps.',
                cta: 'View disruption centre',
                action: () => navigate('railway', { railTab: 'disruptions' }),
              },
              {
                icon: GitBranch,
                title: 'Emergency Alternatives',
                desc: 'When A → B breaks down, automatically detect feasible interchange stations C and rank valid backup trains.',
                cta: 'Try Alternative Engine',
                action: () =>
                  navigate('emergency', {
                    emergency: { originCode: 'GHY', destinationCode: 'HWH', originalTrainNumber: '12346' },
                  }),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card flex flex-col p-5">
                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-zinc-800 dark:text-zinc-200">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.desc}
                  </p>
                  <button
                    onClick={item.action}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    <span>{item.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Honest Architecture Footer */}
      <footer className="border-t border-[var(--border)] px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 text-xs text-zinc-500 sm:flex-row sm:items-center dark:text-zinc-400">
          <p>
            <span className="font-medium text-zinc-700 dark:text-zinc-300">YatraIQ</span> · Running
            on clearly labelled demo datasets until live Google Maps & authorised Indian Railways
            API keys are configured.
          </p>
          <button
            onClick={() => navigate('settings')}
            className="font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
          >
            View provider integration status
          </button>
        </div>
      </footer>
    </div>
  );
}
