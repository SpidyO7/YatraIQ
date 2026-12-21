import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  sessionSecret: process.env.SESSION_SECRET || 'yatraiq-local-dev-secret-change-me',
  dataMode: (process.env.DATA_MODE === 'live' ? 'live' : 'demo') as 'demo' | 'live',
  databaseUrl: process.env.DATABASE_URL || '',
  providers: {
    googleMapsKey: process.env.GOOGLE_MAPS_API_KEY || '',
    railwayProvider: process.env.RAILWAY_API_PROVIDER || '',
    railwayBaseUrl: process.env.RAILWAY_API_BASE_URL || '',
    railwayApiKey: process.env.RAILWAY_API_KEY || '',
    openWeatherKey: process.env.OPENWEATHER_API_KEY || '',
  },
};

export function getProviderStatuses() {
  return [
    {
      id: 'road',
      name: 'Road Traffic & Routing',
      provider: config.providers.googleMapsKey ? 'Google Maps Routes API' : 'Demo Corridor Dataset',
      configured: Boolean(config.providers.googleMapsKey),
      mode: config.providers.googleMapsKey && config.dataMode === 'live' ? 'live' : 'demo',
      fallbackActive: !config.providers.googleMapsKey || config.dataMode !== 'live',
      note: config.providers.googleMapsKey
        ? 'API key detected. Set DATA_MODE=live to enable live Routes API calls.'
        : 'Set GOOGLE_MAPS_API_KEY in server/.env to enable traffic-aware routing.',
    },
    {
      id: 'railway',
      name: 'Indian Railways & NTES',
      provider: config.providers.railwayApiKey
        ? config.providers.railwayProvider || 'Authorised Railway API'
        : 'Demo Railway Dataset',
      configured: Boolean(config.providers.railwayApiKey && config.providers.railwayBaseUrl),
      mode:
        config.providers.railwayApiKey && config.providers.railwayBaseUrl && config.dataMode === 'live'
          ? 'live'
          : 'demo',
      fallbackActive: !(
        config.providers.railwayApiKey &&
        config.providers.railwayBaseUrl &&
        config.dataMode === 'live'
      ),
      note: 'Requires an authorised railway data provider. Never scrapes or fabricates live NTES status.',
    },
    {
      id: 'weather',
      name: 'Weather Conditions',
      provider: config.providers.openWeatherKey ? 'OpenWeather API' : 'Demo Weather Observations',
      configured: Boolean(config.providers.openWeatherKey),
      mode: config.providers.openWeatherKey && config.dataMode === 'live' ? 'live' : 'demo',
      fallbackActive: !config.providers.openWeatherKey || config.dataMode !== 'live',
      note: config.providers.openWeatherKey
        ? 'API key detected.'
        : 'Set OPENWEATHER_API_KEY in server/.env to attach live weather to road corridors.',
    },
    {
      id: 'database',
      name: 'Persistence Layer',
      provider: config.databaseUrl ? 'PostgreSQL + PostGIS' : 'Local JSON Store (Dev)',
      configured: Boolean(config.databaseUrl),
      mode: config.databaseUrl ? 'live' : 'demo',
      fallbackActive: !config.databaseUrl,
      note: 'Full PostgreSQL/PostGIS schema ready at database/schema.sql.',
    },
  ];
}
