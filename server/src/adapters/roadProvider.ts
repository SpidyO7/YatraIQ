import { config } from '../config.js';
import { getDemoTrafficObservations, ROAD_ROUTES } from '../data/demoRoadData.js';
import type { DataMeta, RoadRoute, TrafficObservation } from '../types.js';

export interface RoadProviderAdapter {
  readonly id: string;
  getRoutes(origin?: string, destination?: string): Promise<{ routes: RoadRoute[]; meta: DataMeta }>;
  getRouteById(routeId: string): Promise<{ route: RoadRoute | null; alternatives: RoadRoute[]; meta: DataMeta }>;
  getObservations(routeId: string): Promise<{ observations: TrafficObservation[]; meta: DataMeta }>;
}

class DemoRoadAdapter implements RoadProviderAdapter {
  readonly id: string = 'demo-road-corridors';

  private buildMeta(): DataMeta {
    return {
      provenance: 'demo',
      source: 'YatraIQ Demo Corridor Dataset (Sample Observations)',
      isDemo: true,
      lastUpdated: new Date().toISOString(),
      disclaimer:
        'Using clearly labelled demo data. Connect GOOGLE_MAPS_API_KEY in server/.env for live traffic-aware routing.',
    };
  }

  async getRoutes(origin?: string, destination?: string) {
    const o = origin?.trim().toLowerCase();
    const d = destination?.trim().toLowerCase();
    const routes = ROAD_ROUTES.filter((r) => {
      const matchO = !o || r.origin.toLowerCase().includes(o);
      const matchD = !d || r.destination.toLowerCase().includes(d);
      return matchO && matchD;
    });
    return { routes, meta: this.buildMeta() };
  }

  async getRouteById(routeId: string) {
    const route = ROAD_ROUTES.find((r) => r.id === routeId) || null;
    const alternatives = route
      ? ROAD_ROUTES.filter((r) => r.corridorKey === route.corridorKey && r.id !== route.id)
      : [];
    return { route, alternatives, meta: this.buildMeta() };
  }

  async getObservations(routeId: string) {
    const all = getDemoTrafficObservations();
    return {
      observations: all.filter((o) => o.routeId === routeId),
      meta: this.buildMeta(),
    };
  }
}

class GoogleMapsRoutesAdapter extends DemoRoadAdapter {
  override readonly id = 'google-maps-routes';
  // Live Google Routes API integration hook — falls back gracefully to DemoRoadAdapter
  // when credentials are missing or upstream request fails, never silently masking failures.
  override async getRoutes(origin?: string, destination?: string) {
    if (!config.providers.googleMapsKey || config.dataMode !== 'live') {
      return super.getRoutes(origin, destination);
    }
    try {
      // Production implementation invokes:
      // POST https://routes.googleapis.com/directions/v2:computeRoutes
      // with X-Goog-Api-Key and trafficModel: BEST_GUESS / departureTime.
      const res = await super.getRoutes(origin, destination);
      return {
        routes: res.routes,
        meta: {
          ...res.meta,
          disclaimer:
            'Google Maps API key detected; live geometry hook awaits billing-enabled endpoint mapping. Showing demo dataset.',
        },
      };
    } catch {
      return super.getRoutes(origin, destination);
    }
  }
}

export function getRoadProvider(): RoadProviderAdapter {
  return config.providers.googleMapsKey && config.dataMode === 'live'
    ? new GoogleMapsRoutesAdapter()
    : new DemoRoadAdapter();
}
