import { Router } from 'express';
import { z } from 'zod';
import { getRailProvider } from '../adapters/railProvider.js';
import { getRoadProvider } from '../adapters/roadProvider.js';
import { getDemoRoadLocations, ROAD_ROUTES } from '../data/demoRoadData.js';
import { summarizeTrainList } from '../services/railEngine.js';
import { analyzeRoadRoute } from '../services/trafficEngine.js';

export const journeyRoutes = Router();

journeyRoutes.get('/locations', async (_req, res) => {
  const rail = getRailProvider();
  const { stations } = await rail.getStations();
  res.json({
    roadCities: getDemoRoadLocations(),
    roadCorridors: Array.from(new Set(ROAD_ROUTES.map((r) => r.corridorKey))).map((key) => {
      const primary = ROAD_ROUTES.find((r) => r.corridorKey === key && r.variant === 'fastest')!;
      return {
        corridorKey: key,
        routeId: primary.id,
        origin: primary.origin,
        destination: primary.destination,
        highway: primary.highway,
        distanceKm: primary.distanceKm,
      };
    }),
    stations,
    isDemo: true,
  });
});

const planSchema = z.object({
  origin: z.string().min(1).max(80),
  destination: z.string().min(1).max(80),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  departureTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  mode: z.enum(['road', 'train']),
  preference: z.enum(['fastest', 'reliable', 'least_congested', 'low_toll']).optional(),
});

journeyRoutes.post('/journeys/plan', async (req, res) => {
  const parsed = planSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid journey query', details: parsed.error.flatten() });
    return;
  }

  const { origin, destination, departureDate, departureTime, mode, preference } = parsed.data;

  if (mode === 'road') {
    const roadProvider = getRoadProvider();
    const { routes } = await roadProvider.getRoutes(origin, destination);
    if (!routes.length) {
      res.status(404).json({
        error: `No demo road corridor matched "${origin} → ${destination}". Try Guwahati → Shillong, Bengaluru → Mysuru, Mumbai → Pune, Delhi → Jaipur, or Kolkata → Digha.`,
        availableCorridors: [
          { origin: 'Guwahati', destination: 'Shillong' },
          { origin: 'Bengaluru', destination: 'Mysuru' },
          { origin: 'Mumbai', destination: 'Pune' },
          { origin: 'Delhi', destination: 'Jaipur' },
          { origin: 'Kolkata', destination: 'Digha' },
        ],
      });
      return;
    }

    let chosen = routes[0];
    if (preference === 'least_congested' || preference === 'reliable') {
      chosen = routes.find((r) => r.variant === 'least_congested') || routes[0];
    } else if (preference === 'low_toll') {
      chosen = [...routes].sort((a, b) => a.tollEstimateInr - b.tollEstimateInr)[0];
    } else {
      chosen = routes.find((r) => r.variant === 'fastest') || routes[0];
    }

    const analysis = await analyzeRoadRoute(chosen.id, departureDate, departureTime);
    res.json({ mode: 'road', roadAnalysis: analysis });
    return;
  }

  // Train mode
  const railProvider = getRailProvider();
  const { stations } = await railProvider.getStations();
  const findStationCode = (input: string) => {
    const lower = input.trim().toLowerCase();
    const exact = stations.find((s) => s.code.toLowerCase() === lower);
    if (exact) return exact.code;
    const match = stations.find(
      (s) => s.city.toLowerCase().includes(lower) || s.name.toLowerCase().includes(lower)
    );
    return match?.code || input.trim().toUpperCase();
  };

  const originCode = findStationCode(origin);
  const destinationCode = findStationCode(destination);
  const { trains, meta } = await railProvider.searchTrains({ originCode, destinationCode });

  if (!trains.length) {
    res.status(404).json({
      error: `No direct demo trains matched "${originCode} → ${destinationCode}". Try GHY → HWH, NDLS → HWH, SBC → MAS, MYS → MAS, or MMCT → PUNE.`,
      originCode,
      destinationCode,
    });
    return;
  }

  const summaries = await summarizeTrainList(trains);
  if (preference === 'reliable') {
    summaries.sort((a, b) => b.metrics.reliabilityScore - a.metrics.reliabilityScore);
  } else if (preference === 'fastest') {
    summaries.sort((a, b) => b.train.avgSpeedKmh - a.train.avgSpeedKmh);
  }

  const originStation = stations.find((s) => s.code === originCode) || null;
  const destinationStation = stations.find((s) => s.code === destinationCode) || null;

  res.json({
    mode: 'train',
    trainResults: {
      originStation,
      destinationStation,
      departureDate: departureDate || new Date().toISOString().slice(0, 10),
      trains: summaries,
      meta,
    },
  });
});
