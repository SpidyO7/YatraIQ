import type {
  EmergencySearchResponse,
  ProviderStatus,
  RailwayDisruption,
  RoadRoute,
  SavedTrip,
  Station,
  TrafficAnalysis,
  TrainPerformance,
  TrainSummary,
  TravelAlert,
  UserProfile,
} from '../types';
import { staticFallback } from './staticDemoEngine';

const TOKEN_KEY = 'yatraiq_auth_token';
const API_BASE = ((import.meta as unknown as { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL || '').replace(/\/$/, '');

class StaticHostUnavailableError extends Error {
  constructor() {
    super('Backend API not reachable (static host fallback)');
  }
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage restrictions
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}`, { ...init, headers });
  } catch {
    throw new StaticHostUnavailableError();
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    // Render Static Site / SPA rewrite returned index.html or plain 404 for /api/*
    throw new StaticHostUnavailableError();
  }

  const data = await res.json().catch(() => null);
  if (data === null) {
    throw new StaticHostUnavailableError();
  }
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

async function withFallback<T>(apiCall: () => Promise<T>, fallbackCall: () => T): Promise<T> {
  try {
    return await apiCall();
  } catch (err) {
    if (err instanceof StaticHostUnavailableError) {
      return fallbackCall();
    }
    throw err;
  }
}

export const api = {
  getLocations: () =>
    withFallback(
      () =>
        request<{
          roadCities: Array<{ name: string; region: string }>;
          roadCorridors: Array<{
            corridorKey: string;
            routeId: string;
            origin: string;
            destination: string;
            highway: string;
            distanceKm: number;
          }>;
          stations: Station[];
        }>('/locations'),
      () => staticFallback.getLocations()
    ),

  planJourney: (payload: {
    origin: string;
    destination: string;
    departureDate?: string;
    departureTime?: string;
    mode: 'road' | 'train';
    preference?: 'fastest' | 'reliable' | 'least_congested' | 'low_toll';
  }) =>
    withFallback(
      () =>
        request<{
          mode: 'road' | 'train';
          roadAnalysis?: TrafficAnalysis;
          trainResults?: {
            originStation: Station | null;
            destinationStation: Station | null;
            departureDate: string;
            trains: TrainSummary[];
            meta: { source: string; isDemo: boolean; lastUpdated: string; disclaimer?: string };
          };
        }>('/journeys/plan', { method: 'POST', body: JSON.stringify(payload) }),
      () => staticFallback.planJourney(payload)
    ),

  getRoadRoutes: () =>
    withFallback(
      () => request<{ routes: RoadRoute[] }>('/traffic/routes'),
      () => staticFallback.getRoadRoutes()
    ),

  getTrafficAnalysis: (routeId: string, date?: string, time?: string) => {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (time) qs.set('time', time);
    return withFallback(
      () => request<TrafficAnalysis>(`/traffic/${encodeURIComponent(routeId)}/analysis?${qs}`),
      () => staticFallback.getTrafficAnalysis(routeId, date, time)
    );
  },

  getStations: (q?: string) =>
    withFallback(
      () => request<{ stations: Station[] }>(`/rail/stations${q ? `?q=${encodeURIComponent(q)}` : ''}`),
      () => staticFallback.getStations(q)
    ),

  searchTrains: (params: { q?: string; origin?: string; destination?: string }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.origin) qs.set('origin', params.origin);
    if (params.destination) qs.set('destination', params.destination);
    return withFallback(
      () =>
        request<{ trains: TrainSummary[]; meta: { lastUpdated: string; isDemo: boolean; source: string } }>(
          `/rail/trains?${qs}`
        ),
      () => staticFallback.searchTrains(params)
    );
  },

  getTrainPerformance: (trainNumber: string) =>
    withFallback(
      () => request<TrainPerformance>(`/rail/trains/${encodeURIComponent(trainNumber)}`),
      () => staticFallback.getTrainPerformance(trainNumber)
    ),

  getDisruptions: (params?: { severity?: string; category?: string; trainNumber?: string }) => {
    const qs = new URLSearchParams();
    if (params?.severity) qs.set('severity', params.severity);
    if (params?.category) qs.set('category', params.category);
    if (params?.trainNumber) qs.set('trainNumber', params.trainNumber);
    return withFallback(
      () =>
        request<{ disruptions: RailwayDisruption[]; meta: { lastUpdated: string; isDemo: boolean } }>(
          `/rail/disruptions?${qs}`
        ),
      () => staticFallback.getDisruptions(params)
    );
  },

  findEmergencyAlternatives: (payload: {
    originCode: string;
    destinationCode: string;
    originalTrainNumber?: string;
    minTransferMinutes?: number;
  }) =>
    withFallback(
      () =>
        request<EmergencySearchResponse>('/emergency/alternatives', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () => staticFallback.findEmergencyAlternatives(payload)
    ),

  getTrips: () =>
    withFallback(
      () => request<{ trips: SavedTrip[]; isDemo: boolean }>('/trips'),
      () => staticFallback.getTrips()
    ),
  saveTrip: (trip: Omit<SavedTrip, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) =>
    withFallback(
      () => request<{ trip: SavedTrip }>('/trips', { method: 'POST', body: JSON.stringify(trip) }),
      () => staticFallback.saveTrip(trip)
    ),
  updateTrip: (id: string, patch: Partial<Pick<SavedTrip, 'monitoringEnabled' | 'status' | 'notes'>>) =>
    withFallback(
      () =>
        request<{ trip: SavedTrip }>(`/trips/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        }),
      () => staticFallback.updateTrip(id, patch)
    ),
  deleteTrip: (id: string) =>
    withFallback(
      () => request<{ ok: boolean }>(`/trips/${encodeURIComponent(id)}`, { method: 'DELETE' }),
      () => staticFallback.deleteTrip(id)
    ),

  getAlerts: () =>
    withFallback(
      () => request<{ alerts: TravelAlert[]; isDemo: boolean }>('/alerts'),
      () => staticFallback.getAlerts()
    ),
  markAlertRead: (id: string) =>
    withFallback(
      () => request<{ alert: TravelAlert }>(`/alerts/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
      () => staticFallback.markAlertRead(id)
    ),
  markAllAlertsRead: () =>
    withFallback(
      () => request<{ ok: boolean }>('/alerts/read-all', { method: 'POST' }),
      () => staticFallback.markAllAlertsRead()
    ),

  getProviders: () =>
    withFallback(
      () =>
        request<{
          providers: ProviderStatus[];
          analyticsPipeline: { pythonModule: string; databaseSchema: string };
          serverTime: string;
        }>('/system/providers'),
      () => staticFallback.getProviders()
    ),

  getMe: () =>
    withFallback(
      () => request<{ user: UserProfile; isDemoAccount: boolean }>('/auth/me'),
      () => staticFallback.getMe()
    ),
  login: (email: string, password: string) =>
    request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  signup: (fullName: string, email: string, password: string) =>
    request<{ token: string; user: UserProfile }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    }),
  updateProfile: (patch: Partial<Pick<UserProfile, 'fullName' | 'preferredMode' | 'alertsEnabled'>>) =>
    withFallback(
      () => request<{ user: UserProfile }>('/auth/profile', { method: 'PATCH', body: JSON.stringify(patch) }),
      () => ({ user: { ...staticFallback.getMe().user, ...patch } })
    ),
};

export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return `${rem}m`;
  if (rem === 0) return `${h}h`;
  return `${h}h ${rem}m`;
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
