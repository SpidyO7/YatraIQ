import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import type { SavedTrip, TravelAlert, UserProfile } from '../types.js';

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface DataStoreShape {
  users: StoredUser[];
  trips: SavedTrip[];
  alerts: TravelAlert[];
}

const STORE_PATH = path.resolve(process.cwd(), 'data-store.json');

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const hash = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (hash.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(hash, keyBuf);
}

export function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + 7 * 24 * 3600_000 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', config.sessionSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token?: string): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', config.sessionSecret)
    .update(payload)
    .digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (typeof parsed.exp === 'number' && parsed.exp < Date.now()) return null;
    return typeof parsed.uid === 'string' ? parsed.uid : null;
  } catch {
    return null;
  }
}

function getDefaultStore(): DataStoreShape {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 86400_000).toISOString().slice(0, 10);
  const twoDaysAgo = new Date(now.getTime() - 2 * 86400_000).toISOString().slice(0, 10);
  const demoUserId = 'demo-user-01';

  return {
    users: [
      {
        id: demoUserId,
        email: 'traveller@yatraiq.demo',
        fullName: 'Aarav Sen (Demo)',
        preferredMode: 'both',
        alertsEnabled: true,
        passwordHash: hashPassword('demo1234'),
        createdAt: new Date(now.getTime() - 10 * 86400_000).toISOString(),
      },
    ],
    trips: [
      {
        id: 'trip-seed-ghy-shl',
        userId: demoUserId,
        tripType: 'road',
        title: 'Guwahati → Shillong Evening Drive',
        origin: 'Guwahati',
        destination: 'Shillong',
        referenceId: 'ghy-shl-nh6',
        departureDate: tomorrow,
        departureTime: '18:30',
        status: 'monitoring',
        monitoringEnabled: true,
        estimatedDurationMin: 186,
        reliabilityScore: 71,
        notes: 'Compare 5:30 PM vs 6:30 PM departure window before leaving Khanapara.',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'trip-seed-12346',
        userId: demoUserId,
        tripType: 'train',
        title: '12346 Saraighat Express (GHY → HWH)',
        origin: 'GHY',
        destination: 'HWH',
        referenceId: '12346',
        departureDate: tomorrow,
        departureTime: '12:20',
        status: 'disrupted',
        monitoringEnabled: true,
        estimatedDurationMin: 1015,
        reliabilityScore: 63,
        notes: 'Monitor NBQ–NJP block advisory. Backup interchange evaluated at NJP.',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'trip-seed-22302',
        userId: demoUserId,
        tripType: 'saved_train',
        title: '22302 NJP–Howrah Vande Bharat',
        origin: 'NJP',
        destination: 'HWH',
        referenceId: '22302',
        status: 'upcoming',
        monitoringEnabled: true,
        reliabilityScore: 94,
        notes: 'Preferred high-reliability connecting train from New Jalpaiguri.',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      {
        id: 'trip-seed-del-jai',
        userId: demoUserId,
        tripType: 'road',
        title: 'Delhi → Jaipur (NE4 Expressway)',
        origin: 'Delhi',
        destination: 'Jaipur',
        referenceId: 'del-jai-dmexp',
        departureDate: twoDaysAgo,
        departureTime: '07:30',
        status: 'completed',
        monitoringEnabled: false,
        estimatedDurationMin: 224,
        reliabilityScore: 91,
        notes: 'Completed via NE4 Dausa Link — smooth morning drive.',
        createdAt: new Date(now.getTime() - 3 * 86400_000).toISOString(),
        updatedAt: new Date(now.getTime() - 2 * 86400_000).toISOString(),
      },
    ],
    alerts: [
      {
        id: 'alert-seed-1',
        tripId: 'trip-seed-12346',
        severity: 'critical',
        title: 'Engineering Block affects 12346 Saraighat Express',
        message:
          'NBQ–NJP section block may add 45–95 min delay. Review interchange options at New Jalpaiguri (NJP).',
        sourceLabel: 'Demo Sample Notice (Not Live NTES)',
        isRead: false,
        actionTarget: { page: 'emergency', refId: '12346' },
        createdAt: new Date(now.getTime() - 45 * 60_000).toISOString(),
        isDemo: true,
      },
      {
        id: 'alert-seed-2',
        tripId: 'trip-seed-ghy-shl',
        severity: 'warning',
        title: 'Peak congestion predicted at 6:30 PM (NH6)',
        message:
          'Weekday outbound traffic from Jorabat increases duration noticeably. Leaving at 5:30 PM or using Umroi Bypass is recommended.',
        sourceLabel: 'YatraIQ Traffic Predictor (Demo)',
        isRead: false,
        actionTarget: { page: 'traffic', refId: 'ghy-shl-nh6' },
        createdAt: new Date(now.getTime() - 110 * 60_000).toISOString(),
        isDemo: true,
      },
      {
        id: 'alert-seed-3',
        severity: 'info',
        title: '12302 Howrah Rajdhani · Single-line advisory',
        message:
          'CNB–PRYJ trunk section working under single-line advisory. Verify live running status before travel.',
        sourceLabel: 'Demo Sample Notice (Not Live NTES)',
        isRead: true,
        actionTarget: { page: 'railway', refId: 'disruptions' },
        createdAt: new Date(now.getTime() - 4 * 3600_000).toISOString(),
        isDemo: true,
      },
    ],
  };
}

let state: DataStoreShape | null = null;

function loadStore(): DataStoreShape {
  if (state) return state;
  try {
    if (fs.existsSync(STORE_PATH)) {
      state = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as DataStoreShape;
      return state;
    }
  } catch {
    // Re-seed if corrupted
  }
  state = getDefaultStore();
  persistStore();
  return state;
}

function persistStore() {
  if (!state) return;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Keep in-memory if filesystem write fails
  }
}

export const store = {
  getUsers: () => loadStore().users,
  createUser(email: string, fullName: string, password: string): StoredUser {
    const db = loadStore();
    const user: StoredUser = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      email: email.toLowerCase().trim(),
      fullName: fullName.trim(),
      preferredMode: 'both',
      alertsEnabled: true,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    persistStore();
    return user;
  },
  updateUser(id: string, patch: Partial<Pick<UserProfile, 'fullName' | 'preferredMode' | 'alertsEnabled'>>) {
    const db = loadStore();
    const u = db.users.find((x) => x.id === id);
    if (!u) return null;
    if (patch.fullName !== undefined) u.fullName = patch.fullName.trim();
    if (patch.preferredMode !== undefined) u.preferredMode = patch.preferredMode;
    if (patch.alertsEnabled !== undefined) u.alertsEnabled = patch.alertsEnabled;
    persistStore();
    return u;
  },
  getTrips(userId?: string): SavedTrip[] {
    const db = loadStore();
    const uid = userId || 'demo-user-01';
    return db.trips
      .filter((t) => t.userId === uid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  addTrip(trip: Omit<SavedTrip, 'id' | 'createdAt' | 'updatedAt'>): SavedTrip {
    const db = loadStore();
    const now = new Date().toISOString();
    const newTrip: SavedTrip = {
      ...trip,
      id: `trip-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: now,
      updatedAt: now,
    };
    db.trips.unshift(newTrip);
    persistStore();
    return newTrip;
  },
  updateTrip(id: string, patch: Partial<Pick<SavedTrip, 'monitoringEnabled' | 'status' | 'notes'>>) {
    const db = loadStore();
    const t = db.trips.find((x) => x.id === id);
    if (!t) return null;
    if (patch.monitoringEnabled !== undefined) t.monitoringEnabled = patch.monitoringEnabled;
    if (patch.status !== undefined) t.status = patch.status;
    if (patch.notes !== undefined) t.notes = patch.notes;
    t.updatedAt = new Date().toISOString();
    persistStore();
    return t;
  },
  deleteTrip(id: string): boolean {
    const db = loadStore();
    const before = db.trips.length;
    db.trips = db.trips.filter((x) => x.id !== id);
    persistStore();
    return db.trips.length < before;
  },
  getAlerts(): TravelAlert[] {
    return loadStore().alerts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  markAlertRead(id: string): TravelAlert | null {
    const db = loadStore();
    const a = db.alerts.find((x) => x.id === id);
    if (!a) return null;
    a.isRead = true;
    persistStore();
    return a;
  },
  markAllAlertsRead() {
    const db = loadStore();
    for (const a of db.alerts) a.isRead = true;
    persistStore();
  },
  hashPassword,
};
