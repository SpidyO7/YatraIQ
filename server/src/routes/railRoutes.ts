import { Router } from 'express';
import { getRailProvider } from '../adapters/railProvider.js';
import { getTrainPerformance, summarizeTrainList } from '../services/railEngine.js';

export const railRoutes = Router();

railRoutes.get('/stations', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const provider = getRailProvider();
  res.json(await provider.getStations(q));
});

railRoutes.get('/trains', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q : undefined;
  const originCode = typeof req.query.origin === 'string' ? req.query.origin : undefined;
  const destinationCode = typeof req.query.destination === 'string' ? req.query.destination : undefined;

  const provider = getRailProvider();
  const { trains, meta } = await provider.searchTrains({ query, originCode, destinationCode });
  const results = await summarizeTrainList(trains);
  res.json({ trains: results, meta });
});

railRoutes.get('/trains/:trainNumber', async (req, res) => {
  const performance = await getTrainPerformance(req.params.trainNumber);
  if (!performance) {
    res.status(404).json({ error: `Train ${req.params.trainNumber} not found in demo dataset.` });
    return;
  }
  res.json(performance);
});

railRoutes.get('/disruptions', async (req, res) => {
  const provider = getRailProvider();
  const trainNumber = typeof req.query.trainNumber === 'string' ? req.query.trainNumber : undefined;
  const stationCode = typeof req.query.station === 'string' ? req.query.station : undefined;
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const severity = typeof req.query.severity === 'string' ? req.query.severity : undefined;

  res.json(await provider.getDisruptions({ trainNumber, stationCode, category, severity }));
});
