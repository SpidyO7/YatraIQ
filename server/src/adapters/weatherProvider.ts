import { config } from '../config.js';
import type { DataProvenance } from '../types.js';

export interface WeatherSummary {
  condition: string;
  temperatureC: number;
  precipitationChancePct: number;
  visibilityNote: string;
  provenance: DataProvenance;
}

const REGION_BASELINES: Record<string, Omit<WeatherSummary, 'provenance'>> = {
  'guwahati-shillong': {
    condition: 'Cool & light mist near Umiam',
    temperatureC: 17,
    precipitationChancePct: 30,
    visibilityNote: 'Reduced visibility after 6:00 PM on upper hill stretches.',
  },
  'bengaluru-mysuru': {
    condition: 'Partly cloudy',
    temperatureC: 24,
    precipitationChancePct: 15,
    visibilityNote: 'Good highway visibility along NH275.',
  },
  'mumbai-pune': {
    condition: 'Hazy near Khalapur · light breeze',
    temperatureC: 26,
    precipitationChancePct: 20,
    visibilityNote: 'Mild haze reported in Bor Ghat tunnel approaches.',
  },
  'delhi-jaipur': {
    condition: 'Winter haze',
    temperatureC: 16,
    precipitationChancePct: 5,
    visibilityNote: 'Watch for patchy evening haze between Dharuhera & Behror.',
  },
  'kolkata-digha': {
    condition: 'Warm coastal breeze',
    temperatureC: 25,
    precipitationChancePct: 18,
    visibilityNote: 'Clear visibility across Kolaghat and NH116B.',
  },
};

export async function getWeatherForCorridor(corridorKey: string): Promise<WeatherSummary> {
  // Live OpenWeather integration hook when OPENWEATHER_API_KEY + DATA_MODE=live are set
  if (config.providers.openWeatherKey && config.dataMode === 'live') {
    return {
      ...(REGION_BASELINES[corridorKey] || REGION_BASELINES['guwahati-shillong']),
      provenance: 'demo',
    };
  }
  return {
    ...(REGION_BASELINES[corridorKey] || REGION_BASELINES['guwahati-shillong']),
    provenance: 'demo',
  };
}
