import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  Bookmark,
  Car,
  CheckCheck,
  Trash2,
  TrainFront,
} from 'lucide-react';
import { useState } from 'react';
import { api, formatDuration, formatRelativeTime } from '../api/client';
import { DataBadge } from '../components/DataBadge';
import { EmptyState } from '../components/EmptyState';
import { useApp } from '../context/AppContext';

export function MyTripsPage() {
  const { trips, alerts, refreshTripsAndAlerts, navigate, notify } = useApp();
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'trains' | 'completed'>('all');

  const filteredTrips = trips.filter((t) => {
    if (filter === 'upcoming') return t.status === 'upcoming' || t.status === 'monitoring' || t.status === 'disrupted';
    if (filter === 'trains') return t.tripType === 'train' || t.tripType === 'saved_train';
    if (filter === 'completed') return t.status === 'completed';
    return true;
  });

  const handleToggleMonitor = async (id: string, current: boolean) => {
    await api.updateTrip(id, { monitoringEnabled: !current });
    await refreshTripsAndAlerts();
    notify(!current ? 'Monitoring enabled for trip.' : 'Monitoring paused.', 'info');
  };

  const handleDeleteTrip = async (id: string) => {
    await api.deleteTrip(id);
    await refreshTripsAndAlerts();
    notify('Removed trip from My Trips.', 'success');
  };

  const handleReadAlert = async (id: string) => {
    await api.markAlertRead(id);
    await refreshTripsAndAlerts();
  };

  const handleReadAll = async () => {
    await api.markAllAlertsRead();
    await refreshTripsAndAlerts();
    notify('All notifications marked read.', 'success');
  };

  return (
    <div className="animate-in mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            My Trips
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Saved journeys, monitored corridors, saved trains, and disruption notifications.
          </p>
        </div>
        <DataBadge provenance="demo" label="Persisted locally (dev store)" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Saved Trips Column */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all' as const, label: `All (${trips.length})` },
              { id: 'upcoming' as const, label: 'Upcoming & Monitored' },
              { id: 'trains' as const, label: 'Saved Trains' },
              { id: 'completed' as const, label: 'Historical' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === f.id
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border border-[var(--border)] bg-[var(--surface)] text-zinc-600 hover:bg-[var(--surface-muted)] dark:text-zinc-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredTrips.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved trips in this view"
              description="Plan a route in Explore or save a train from Railway Intelligence to start monitoring it here."
              action={
                <button
                  onClick={() => navigate('explore')}
                  className="btn-primary h-8 px-3 text-xs"
                >
                  Plan a journey
                </button>
              }
            />
          ) : (
            filteredTrips.map((trip) => {
              const Icon = trip.tripType === 'road' ? Car : TrainFront;
              return (
                <div key={trip.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-zinc-700 dark:text-zinc-300">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {trip.title}
                          </h3>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${
                              trip.status === 'disrupted'
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                                : trip.status === 'monitoring'
                                  ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400'
                                  : trip.status === 'completed'
                                    ? 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {trip.status}
                          </span>
                        </div>
                        <p className="font-mono-num mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          {trip.origin} → {trip.destination}
                          {trip.departureDate ? ` · ${trip.departureDate}` : ''}
                          {trip.departureTime ? ` ${trip.departureTime}` : ''}
                          {trip.estimatedDurationMin
                            ? ` · Est. ${formatDuration(trip.estimatedDurationMin)}`
                            : ''}
                          {trip.reliabilityScore ? ` · Rel ${trip.reliabilityScore}/100` : ''}
                        </p>
                        {trip.notes && (
                          <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                            {trip.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => void handleToggleMonitor(trip.id, trip.monitoringEnabled)}
                        className={`flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                          trip.monitoringEnabled
                            ? 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-400'
                            : 'border-[var(--border)] text-zinc-400 hover:text-zinc-700'
                        }`}
                        title={trip.monitoringEnabled ? 'Monitoring ON' : 'Monitoring PAUSED'}
                        aria-label="Toggle monitoring"
                      >
                        {trip.monitoringEnabled ? (
                          <Bell className="h-3.5 w-3.5" />
                        ) : (
                          <BellOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        onClick={() => void handleDeleteTrip(trip.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] text-zinc-400 hover:border-rose-300 hover:text-rose-600"
                        title="Remove trip"
                        aria-label="Remove trip"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                    {trip.tripType === 'road' ? (
                      <button
                        onClick={() => navigate('traffic', { routeId: trip.referenceId })}
                        className="btn-secondary inline-flex h-7 items-center gap-1 px-2.5 text-[11px]"
                      >
                        <span>Open traffic analytics</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() =>
                            navigate('railway', {
                              railTab: 'performance',
                              trainNumber: trip.referenceId,
                            })
                          }
                          className="btn-secondary inline-flex h-7 items-center gap-1 px-2.5 text-[11px]"
                        >
                          <span>7-day performance</span>
                        </button>
                        {trip.status === 'disrupted' && (
                          <button
                            onClick={() =>
                              navigate('emergency', {
                                emergency: {
                                  originCode: trip.origin,
                                  destinationCode: trip.destination,
                                  originalTrainNumber: trip.referenceId,
                                },
                              })
                            }
                            className="inline-flex h-7 items-center gap-1 rounded-md bg-rose-600 px-2.5 text-[11px] font-medium text-white hover:bg-rose-700"
                          >
                            <span>FIND ALTERNATIVE JOURNEY</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Alerts & Disruption Notifications */}
        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Travel alerts & notifications
            </h2>
            {alerts.some((a) => !a.isRead) && (
              <button
                onClick={() => void handleReadAll()}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {alerts.map((alert) => {
              const borderAccent =
                alert.severity === 'critical'
                  ? 'border-l-rose-500'
                  : alert.severity === 'warning'
                    ? 'border-l-amber-500'
                    : 'border-l-blue-500';
              return (
                <div
                  key={alert.id}
                  className={`card border-l-[3px] p-4 ${borderAccent} ${
                    alert.isRead ? 'opacity-70' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          alert.severity === 'critical'
                            ? 'text-rose-500'
                            : alert.severity === 'warning'
                              ? 'text-amber-500'
                              : 'text-blue-500'
                        }`}
                      />
                      <div>
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {alert.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {alert.message}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                    <span>
                      {alert.sourceLabel} · {formatRelativeTime(alert.createdAt)}
                    </span>
                    <div className="flex items-center gap-3">
                      {!alert.isRead && (
                        <button
                          onClick={() => void handleReadAlert(alert.id)}
                          className="font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        >
                          Mark read
                        </button>
                      )}
                      {alert.actionTarget && (
                        <button
                          onClick={() => {
                            if (alert.actionTarget!.page === 'emergency') {
                              navigate('emergency', {
                                emergency: {
                                  originCode: 'GHY',
                                  destinationCode: 'HWH',
                                  originalTrainNumber: alert.actionTarget!.refId || '12346',
                                },
                              });
                            } else if (alert.actionTarget!.page === 'traffic') {
                              navigate('traffic', { routeId: alert.actionTarget!.refId });
                            } else if (alert.actionTarget!.page === 'railway') {
                              navigate('railway', { railTab: 'disruptions' });
                            }
                          }}
                          className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                        >
                          Inspect
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
