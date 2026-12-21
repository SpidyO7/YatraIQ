import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { PageId, SavedTrip, TravelAlert, UserProfile } from '../types';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface EmergencyContextPayload {
  originCode: string;
  destinationCode: string;
  originalTrainNumber?: string;
}

interface AppContextValue {
  page: PageId;
  navigate: (page: PageId, opts?: {
    routeId?: string;
    trainNumber?: string;
    railTab?: 'search' | 'performance' | 'disruptions';
    emergency?: EmergencyContextPayload;
  }) => void;
  selectedRouteId: string;
  setSelectedRouteId: (id: string) => void;
  selectedTrainNumber: string;
  setSelectedTrainNumber: (num: string) => void;
  railTab: 'search' | 'performance' | 'disruptions';
  setRailTab: (tab: 'search' | 'performance' | 'disruptions') => void;
  emergencySeed: EmergencyContextPayload;
  setEmergencySeed: (seed: EmergencyContextPayload) => void;
  trips: SavedTrip[];
  alerts: TravelAlert[];
  unreadAlertsCount: number;
  refreshTripsAndAlerts: () => Promise<void>;
  saveTrip: (trip: Omit<SavedTrip, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: 'info' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [page, setPage] = useState<PageId>('landing');
  const [selectedRouteId, setSelectedRouteId] = useState('ghy-shl-nh6');
  const [selectedTrainNumber, setSelectedTrainNumber] = useState('12346');
  const [railTab, setRailTab] = useState<'search' | 'performance' | 'disruptions'>('search');
  const [emergencySeed, setEmergencySeed] = useState<EmergencyContextPayload>({
    originCode: 'GHY',
    destinationCode: 'HWH',
    originalTrainNumber: '12346',
  });
  const [trips, setTrips] = useState<SavedTrip[]>([]);
  const [alerts, setAlerts] = useState<TravelAlert[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshTripsAndAlerts = useCallback(async () => {
    try {
      const [tripsRes, alertsRes] = await Promise.all([api.getTrips(), api.getAlerts()]);
      setTrips(tripsRes.trips);
      setAlerts(alertsRes.alerts);
    } catch {
      // Quietly keep current state if server temporarily unreachable
    }
  }, []);

  useEffect(() => {
    void refreshTripsAndAlerts();
    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null));
  }, [refreshTripsAndAlerts]);

  const navigate = useCallback<AppContextValue['navigate']>((nextPage, opts) => {
    if (opts?.routeId) setSelectedRouteId(opts.routeId);
    if (opts?.trainNumber) setSelectedTrainNumber(opts.trainNumber);
    if (opts?.railTab) setRailTab(opts.railTab);
    if (opts?.emergency) setEmergencySeed(opts.emergency);
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const saveTrip = useCallback<AppContextValue['saveTrip']>(
    async (trip) => {
      const res = await api.saveTrip(trip);
      setTrips((prev) => [res.trip, ...prev]);
      notify(`Saved "${trip.title}" to My Trips`, 'success');
    },
    [notify]
  );

  const unreadAlertsCount = alerts.filter((a) => !a.isRead).length;

  return (
    <AppContext.Provider
      value={{
        page,
        navigate,
        selectedRouteId,
        setSelectedRouteId,
        selectedTrainNumber,
        setSelectedTrainNumber,
        railTab,
        setRailTab,
        emergencySeed,
        setEmergencySeed,
        trips,
        alerts,
        unreadAlertsCount,
        refreshTripsAndAlerts,
        saveTrip,
        user,
        setUser,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
