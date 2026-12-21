import { Router } from 'express';
import { getRoadProvider } from '../adapters/roadProvider.js';
import { analyzeRoadRoute } from '../services/trafficEngine.js';

export const trafficRoutes = Router();

trafficRoutes.get('/routes', async (req, res) => {
  const origin = typeof req.query.origin === 'string' ? req.query.origin : undefined;
  const destination = typeof req.query.destination === 'string' ? req.query.destination : undefined;
  const provider = getRoadProvider();
  const data = await provider.getRoutes(origin, destination);
  res.json(data);
});

trafficRoutes.get('/:routeId/analysis', async (req, res) => {
  const { routeId } = req.params;
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  const time = typeof req.query.time === 'string' ? req.query.time : undefined;
  const analysis = await analyzeRoadRoute(routeId, date, time);
  if (!analysis) {
    res.status(404).json({ error: `Road route "${routeId}" not found.` });
    return;
  }
  res.json(analysis);
});
