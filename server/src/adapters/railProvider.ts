import { config } from '../config.js';
import { getDemoDisruptions, getDemoTrainHistory, STATIONS, TRAINS } from '../data/demoRailData.js';
import type { DataMeta, RailwayDisruption, Station, Train, TrainRunningRecord } from '../types.js';

export interface RailProviderAdapter {
  readonly id: string;
  getStations(query?: string): Promise<{ stations: Station[]; meta: DataMeta }>;
  searchTrains(params: {
    query?: string;
    originCode?: string;
    destinationCode?: string;
  }): Promise<{ trains: Train[]; meta: DataMeta }>;
  getTrainByNumber(trainNumber: string): Promise<{ train: Train | null; meta: DataMeta }>;
  getTrainHistory(train: Train): Promise<{ history: TrainRunningRecord[]; meta: DataMeta }>;
  getDisruptions(params?: {
    trainNumber?: string;
    stationCode?: string;
    category?: string;
    severity?: string;
  }): Promise<{ disruptions: RailwayDisruption[]; meta: DataMeta }>;
}

class DemoRailAdapter implements RailProviderAdapter {
  readonly id = 'demo-indian-railways';

  private buildMeta(): DataMeta {
    return {
      provenance: 'demo',
      source: 'YatraIQ Demo Railway Dataset (Not Live NTES)',
      isDemo: true,
      lastUpdated: new Date().toISOString(),
      disclaimer:
        'Demo mode: running histories and disruption notices are illustrative samples. Always verify live status on official NTES / IRCTC before boarding.',
    };
  }

  async getStations(query?: string) {
    const q = query?.trim().toLowerCase();
    const stations = q
      ? STATIONS.filter(
          (s) =>
            s.code.toLowerCase().includes(q) ||
            s.name.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q)
        )
      : STATIONS;
    return { stations, meta: this.buildMeta() };
  }

  async searchTrains(params: { query?: string; originCode?: string; destinationCode?: string }) {
    const q = params.query?.trim().toLowerCase();
    const o = params.originCode?.trim().toUpperCase();
    const d = params.destinationCode?.trim().toUpperCase();

    const trains = TRAINS.filter((t) => {
      if (q) {
        const hit =
          t.trainNumber.toLowerCase().includes(q) ||
          t.trainName.toLowerCase().includes(q) ||
          t.stops.some(
            (s) =>
              s.stationCode.toLowerCase().includes(q) || s.stationName.toLowerCase().includes(q)
          );
        if (!hit) return false;
      }
      if (o && d) {
        const oi = t.stops.findIndex((s) => s.stationCode === o);
        const di = t.stops.findIndex((s) => s.stationCode === d);
        return oi !== -1 && di !== -1 && oi < di;
      }
      if (o) return t.stops.some((s) => s.stationCode === o);
      if (d) return t.stops.some((s) => s.stationCode === d);
      return true;
    });

    return { trains, meta: this.buildMeta() };
  }

  async getTrainByNumber(trainNumber: string) {
    const train = TRAINS.find((t) => t.trainNumber === trainNumber.trim()) || null;
    return { train, meta: this.buildMeta() };
  }

  async getTrainHistory(train: Train) {
    return { history: getDemoTrainHistory(train), meta: this.buildMeta() };
  }

  async getDisruptions(params?: {
    trainNumber?: string;
    stationCode?: string;
    category?: string;
    severity?: string;
  }) {
    let list = getDemoDisruptions();
    if (params?.trainNumber) {
      list = list.filter((d) => d.affectedTrains.includes(params.trainNumber!));
    }
    if (params?.stationCode) {
      const code = params.stationCode.toUpperCase();
      list = list.filter((d) => d.affectedStations.includes(code));
    }
    if (params?.category && params.category !== 'all') {
      list = list.filter((d) => d.category === params.category);
    }
    if (params?.severity && params.severity !== 'all') {
      list = list.filter((d) => d.severity === params.severity);
    }
    return { disruptions: list, meta: this.buildMeta() };
  }
}

export function getRailProvider(): RailProviderAdapter {
  // Production authorised NTES/railway gateway adapter swaps in here when configured.
  void config.providers.railwayApiKey;
  return new DemoRailAdapter();
}
