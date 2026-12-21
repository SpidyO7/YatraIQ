import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { authRoutes } from './routes/authRoutes.js';
import { emergencyRoutes } from './routes/emergencyRoutes.js';
import { journeyRoutes } from './routes/journeyRoutes.js';
import { railRoutes } from './routes/railRoutes.js';
import { trafficRoutes } from './routes/trafficRoutes.js';
import { tripsRoutes } from './routes/tripsRoutes.js';

const app = express();

app.use(
  cors({
    origin: [config.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Minimal security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'YatraIQ Travel Intelligence API',
    dataMode: config.dataMode,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', journeyRoutes);
app.use('/api/traffic', trafficRoutes);
app.use('/api/rail', railRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api', tripsRoutes);
app.use('/api/auth', authRoutes);

// Serve built client when running single-server production build (works from any cwd)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistCandidates = [
  path.resolve(__dirname, '../../client/dist'),
  path.resolve(process.cwd(), '../client/dist'),
  path.resolve(process.cwd(), 'client/dist'),
];
const clientDist = clientDistCandidates.find((p) => fs.existsSync(p));
if (clientDist) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global error handler
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[YatraIQ API Error]', err);
  res.status(500).json({ error: 'Unexpected server error. Please try again.' });
});

app.listen(config.port, () => {
  console.log(`YatraIQ API server listening on http://localhost:${config.port} (mode: ${config.dataMode})`);
});
