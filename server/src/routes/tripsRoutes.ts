import { Router } from 'express';
import { z } from 'zod';
import { getProviderStatuses } from '../config.js';
import { store, verifyToken } from '../services/store.js';

export const tripsRoutes = Router();

function getReqUserId(authHeader?: string): string {
  if (authHeader?.startsWith('Bearer ')) {
    const uid = verifyToken(authHeader.slice(7));
    if (uid) return uid;
  }
  return 'demo-user-01';
}

tripsRoutes.get('/trips', (req, res) => {
  const userId = getReqUserId(req.headers.authorization);
  res.json({ trips: store.getTrips(userId), isDemo: true });
});

const createTripSchema = z.object({
  tripType: z.enum(['road', 'train', 'saved_train']),
  title: z.string().min(2).max(120),
  origin: z.string().min(1).max(80),
  destination: z.string().min(1).max(80),
  referenceId: z.string().min(1).max(40),
  departureDate: z.string().optional(),
  departureTime: z.string().optional(),
  status: z.enum(['upcoming', 'monitoring', 'completed', 'disrupted']).default('upcoming'),
  monitoringEnabled: z.boolean().default(true),
  notes: z.string().max(400).optional(),
  estimatedDurationMin: z.number().optional(),
  reliabilityScore: z.number().optional(),
});

tripsRoutes.post('/trips', (req, res) => {
  const parsed = createTripSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid trip payload', details: parsed.error.flatten() });
    return;
  }
  const userId = getReqUserId(req.headers.authorization);
  const created = store.addTrip({ ...parsed.data, userId });
  res.status(201).json({ trip: created });
});

const updateTripSchema = z.object({
  monitoringEnabled: z.boolean().optional(),
  status: z.enum(['upcoming', 'monitoring', 'completed', 'disrupted']).optional(),
  notes: z.string().max(400).optional(),
});

tripsRoutes.patch('/trips/:id', (req, res) => {
  const parsed = updateTripSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload' });
    return;
  }
  const updated = store.updateTrip(req.params.id, parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Saved trip not found.' });
    return;
  }
  res.json({ trip: updated });
});

tripsRoutes.delete('/trips/:id', (req, res) => {
  const deleted = store.deleteTrip(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Saved trip not found.' });
    return;
  }
  res.json({ ok: true });
});

tripsRoutes.get('/alerts', (_req, res) => {
  res.json({ alerts: store.getAlerts(), isDemo: true });
});

tripsRoutes.patch('/alerts/:id/read', (req, res) => {
  const updated = store.markAlertRead(req.params.id);
  if (!updated) {
    res.status(404).json({ error: 'Alert not found.' });
    return;
  }
  res.json({ alert: updated });
});

tripsRoutes.post('/alerts/read-all', (_req, res) => {
  store.markAllAlertsRead();
  res.json({ ok: true });
});

tripsRoutes.get('/system/providers', (_req, res) => {
  res.json({
    providers: getProviderStatuses(),
    analyticsPipeline: {
      pythonModule: 'analytics/traffic_predictor.py & analytics/train_reliability.py',
      databaseSchema: 'database/schema.sql (PostgreSQL + PostGIS, 14 tables)',
    },
    serverTime: new Date().toISOString(),
  });
});
