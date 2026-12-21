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

const TOKEN_KEY = 'yatraiq_auth_token';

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

  const res = await fetch(`/api${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getLocations: () =>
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

  planJourney: (payload: {
    origin: string;
    destination: string;
    departureDate?: string;
    departureTime?: string;
    mode: 'road' | 'train';
    preference?: 'fastest' | 'reliable' | 'least_congested' | 'low_toll';
  }) =>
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

  getRoadRoutes: () => request<{ routes: RoadRoute[] }>('/traffic/routes'),

  getTrafficAnalysis: (routeId: string, date?: string, time?: string) => {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (time) qs.set('time', time);
    return request<TrafficAnalysis>(`/traffic/${encodeURIComponent(routeId)}/analysis?${qs}`);
  },

  getStations: (q?: string) =>
    request<{ stations: Station[] }>(`/rail/stations${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  searchTrains: (params: { q?: string; origin?: string; destination?: string }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.origin) qs.set('origin', params.origin);
    if (params.destination) qs.set('destination', params.destination);
    return request<{ trains: TrainSummary[]; meta: { lastUpdated: string; isDemo: boolean; source: string } }>(
      `/rail/trains?${qs}`
    );
  },

  getTrainPerformance: (trainNumber: string) =>
    request<TrainPerformance>(`/rail/trains/${encodeURIComponent(trainNumber)}`),

  getDisruptions: (params?: { severity?: string; category?: string; trainNumber?: string }) => {
    const qs = new URLSearchParams();
    if (params?.severity) qs.set('severity', params.severity);
    if (params?.category) qs.set('category', params.category);
    if (params?.trainNumber) qs.set('trainNumber', params.trainNumber);
    return request<{ disruptions: RailwayDisruption[]; meta: { lastUpdated: string; isDemo: boolean } }>(
      `/rail/disruptions?${qs}`
    );
  },

  findEmergencyAlternatives: (payload: {
    originCode: string;
    destinationCode: string;
    originalTrainNumber?: string;
    minTransferMinutes?: number;
  }) =>
    request<EmergencySearchResponse>('/emergency/alternatives', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getTrips: () => request<{ trips: SavedTrip[]; isDemo: boolean }>('/trips'),
  saveTrip: (trip: Omit<SavedTrip, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) =>
    request<{ trip: SavedTrip }>('/trips', { method: 'POST', body: JSON.stringify(trip) }),
  updateTrip: (id: string, patch: Partial<Pick<SavedTrip, 'monitoringEnabled' | 'status' | 'notes'>>) =>
    request<{ trip: SavedTrip }>(`/trips/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteTrip: (id: string) =>
    request<{ ok: boolean }>(`/trips/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getAlerts: () => request<{ alerts: TravelAlert[]; isDemo: boolean }>('/alerts'),
  markAlertRead: (id: string) =>
    request<{ alert: TravelAlert }>(`/alerts/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  markAllAlertsRead: () => request<{ ok: boolean }>('/alerts/read-all', { method: 'POST' }),

  getProviders: () =>
    request<{
      providers: ProviderStatus[];
      analyticsPipeline: { pythonModule: string; databaseSchema: string };
      serverTime: string;
    }>('/system/providers'),

  getMe: () => request<{ user: UserProfile; isDemoAccount: boolean }>('/auth/me'),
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
    request<{ user: UserProfile }>('/auth/profile', { method: 'PATCH', body: JSON.stringify(patch) }),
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
