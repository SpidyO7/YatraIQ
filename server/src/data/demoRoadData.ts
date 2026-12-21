import type { CongestionLevel, RoadRoute, TrafficObservation } from '../types.js';

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const ROAD_ROUTES: RoadRoute[] = [
  // 1. Guwahati -> Shillong (Prompt Hero Example)
  {
    id: 'ghy-shl-nh6',
    corridorKey: 'guwahati-shillong',
    name: 'NH6 via Nongpoh & Umiam',
    variant: 'fastest',
    origin: 'Guwahati',
    destination: 'Shillong',
    highway: 'NH6',
    region: 'Assam · Meghalaya',
    distanceKm: 98,
    baseDurationMin: 135,
    currentDurationMin: 158,
    currentCongestion: 'moderate',
    tollEstimateInr: 195,
    surfaceNote: '4-lane divided highway; steep hill gradients past Jorabat with frequent fog after dusk.',
    coordinates: [
      { lat: 26.1445, lng: 91.7362 }, // Guwahati
      { lat: 26.1032, lng: 91.8350 }, // Khanapara / Jorabat
      { lat: 25.9985, lng: 91.8620 }, // Byrnihat
      { lat: 25.9012, lng: 91.8830 }, // Nongpoh
      { lat: 25.7640, lng: 91.9012 }, // Barapani / Umiam
      { lat: 25.6751, lng: 91.9001 }, // Mawiong
      { lat: 25.5788, lng: 91.8933 }, // Shillong
    ],
    warnings: [
      'Jorabat–Khanapara exit experiences heavy outbound freight congestion 5:30 PM – 8:00 PM on weekdays.',
      'Light mist commonly reported near Umiam Lake after 6:00 PM.',
    ],
  },
  {
    id: 'ghy-shl-umroi',
    corridorKey: 'guwahati-shillong',
    name: 'Shillong Bypass via Umroi',
    variant: 'least_congested',
    origin: 'Guwahati',
    destination: 'Shillong',
    highway: 'NH6 → NH40E',
    region: 'Assam · Meghalaya',
    distanceKm: 112,
    baseDurationMin: 148,
    currentDurationMin: 154,
    currentCongestion: 'low',
    tollEstimateInr: 230,
    surfaceNote: 'Wider outer bypass avoiding Mawiong & Police Bazar bottlenecks; ideal at peak evening hours.',
    coordinates: [
      { lat: 26.1445, lng: 91.7362 },
      { lat: 26.1032, lng: 91.8350 },
      { lat: 25.9985, lng: 91.8620 },
      { lat: 25.9012, lng: 91.8830 },
      { lat: 25.7890, lng: 91.9460 }, // Umiam turnoff east
      { lat: 25.7025, lng: 91.9765 }, // Umroi Airport road
      { lat: 25.6220, lng: 91.9480 }, // Mawryngkneng / Diengpasoh
      { lat: 25.5788, lng: 91.8933 },
    ],
    warnings: [
      'Adds 14 km total distance but typically saves 15–25 min during evening peak ingress into Shillong.',
    ],
  },
  {
    id: 'ghy-shl-sonapur',
    corridorKey: 'guwahati-shillong',
    name: 'Sonapur – Umsning Scenic Alt',
    variant: 'alternative',
    origin: 'Guwahati',
    destination: 'Shillong',
    highway: 'NH27 → State Link',
    region: 'Assam · Meghalaya',
    distanceKm: 121,
    baseDurationMin: 172,
    currentDurationMin: 184,
    currentCongestion: 'low',
    tollEstimateInr: 140,
    surfaceNote: 'Narrower hill sections between Sonapur and Umsning; avoid during heavy monsoon advisories.',
    coordinates: [
      { lat: 26.1445, lng: 91.7362 },
      { lat: 26.1180, lng: 91.9640 }, // Sonapur
      { lat: 25.9890, lng: 91.9910 },
      { lat: 25.8450, lng: 91.9720 },
      { lat: 25.7440, lng: 91.9300 },
      { lat: 25.5788, lng: 91.8933 },
    ],
    warnings: [
      'Limited street lighting past 6:30 PM on single-lane hill connectors.',
    ],
  },

  // 2. Bengaluru -> Mysuru
  {
    id: 'blr-mys-exp',
    corridorKey: 'bengaluru-mysuru',
    name: 'Bengaluru–Mysuru Expressway',
    variant: 'fastest',
    origin: 'Bengaluru',
    destination: 'Mysuru',
    highway: 'NH275',
    region: 'Karnataka',
    distanceKm: 142,
    baseDurationMin: 105,
    currentDurationMin: 128,
    currentCongestion: 'moderate',
    tollEstimateInr: 320,
    surfaceNote: 'Access-controlled 6-lane expressway; bottleneck typically at Kengeri / NICE Road entry.',
    coordinates: [
      { lat: 12.9716, lng: 77.5946 },
      { lat: 12.9050, lng: 77.4820 }, // Kengeri
      { lat: 12.7900, lng: 77.3650 }, // Bidadi
      { lat: 12.7150, lng: 77.2810 }, // Ramanagara
      { lat: 12.5218, lng: 76.8951 }, // Mandya
      { lat: 12.4237, lng: 76.6829 }, // Srirangapatna
      { lat: 12.2958, lng: 76.6394 }, // Mysuru
    ],
    warnings: [
      'High weekend outbound surge on Saturdays 7:00 AM – 10:30 AM and Sundays 4:30 PM – 8:30 PM.',
    ],
  },
  {
    id: 'blr-mys-kanakapura',
    corridorKey: 'bengaluru-mysuru',
    name: 'Kanakapura – Malavalli Route',
    variant: 'least_congested',
    origin: 'Bengaluru',
    destination: 'Mysuru',
    highway: 'NH948',
    region: 'Karnataka',
    distanceKm: 158,
    baseDurationMin: 165,
    currentDurationMin: 170,
    currentCongestion: 'low',
    tollEstimateInr: 0,
    surfaceNote: 'Toll-free divided/2-lane mix through Kanakapura & Bannur; lower peak volatility.',
    coordinates: [
      { lat: 12.9716, lng: 77.5946 },
      { lat: 12.7420, lng: 77.4600 },
      { lat: 12.5462, lng: 77.4199 }, // Kanakapura
      { lat: 12.3850, lng: 77.0580 }, // Malavalli
      { lat: 12.3330, lng: 76.8600 }, // Bannur
      { lat: 12.2958, lng: 76.6394 },
    ],
    warnings: ['Speed breakers near town limits; ideal bypass if NH275 has toll-plaza queues.'],
  },
  {
    id: 'blr-mys-kunigal',
    corridorKey: 'bengaluru-mysuru',
    name: 'Magadi – Nagamangala Alt',
    variant: 'alternative',
    origin: 'Bengaluru',
    destination: 'Mysuru',
    highway: 'SH85 → NH150A',
    region: 'Karnataka',
    distanceKm: 166,
    baseDurationMin: 185,
    currentDurationMin: 192,
    currentCongestion: 'low',
    tollEstimateInr: 90,
    surfaceNote: 'Rural corridor with minimal heavy commercial traffic.',
    coordinates: [
      { lat: 12.9716, lng: 77.5946 },
      { lat: 12.9570, lng: 77.2290 },
      { lat: 12.8200, lng: 76.7370 },
      { lat: 12.5120, lng: 76.6800 },
      { lat: 12.2958, lng: 76.6394 },
    ],
    warnings: ['Longer travel time; recommended only during severe NH275 incidents.'],
  },

  // 3. Mumbai -> Pune
  {
    id: 'bom-pnq-exp',
    corridorKey: 'mumbai-pune',
    name: 'Mumbai–Pune Expressway',
    variant: 'fastest',
    origin: 'Mumbai',
    destination: 'Pune',
    highway: 'MPEW',
    region: 'Maharashtra',
    distanceKm: 149,
    baseDurationMin: 142,
    currentDurationMin: 181,
    currentCongestion: 'high',
    tollEstimateInr: 320,
    surfaceNote: '6-lane expressway; Bor Ghat (Khandala–Lonavala) prone to slow-moving heavy vehicles.',
    coordinates: [
      { lat: 19.0760, lng: 72.8777 },
      { lat: 19.0170, lng: 73.0400 }, // Navi Mumbai
      { lat: 18.8800, lng: 73.1750 }, // Khalapur
      { lat: 18.7557, lng: 73.4091 }, // Lonavala
      { lat: 18.7160, lng: 73.6800 }, // Talegaon
      { lat: 18.5204, lng: 73.8567 }, // Pune
    ],
    warnings: [
      'Peak weekday outbound congestion near Kalamboli & Khalapur toll plazas (6:00 PM – 8:30 PM).',
      'Watch for fog and speed enforcement cameras through Khandala ghat tunnels.',
    ],
  },
  {
    id: 'bom-pnq-oldnh48',
    corridorKey: 'mumbai-pune',
    name: 'Old Mumbai–Pune Highway (NH48)',
    variant: 'least_congested',
    origin: 'Mumbai',
    destination: 'Pune',
    highway: 'NH48',
    region: 'Maharashtra',
    distanceKm: 156,
    baseDurationMin: 186,
    currentDurationMin: 198,
    currentCongestion: 'moderate',
    tollEstimateInr: 0,
    surfaceNote: 'Alternative during expressway tunnel maintenance or ghat blockages.',
    coordinates: [
      { lat: 19.0760, lng: 72.8777 },
      { lat: 18.9900, lng: 73.1150 }, // Panvel
      { lat: 18.7860, lng: 73.3460 }, // Khopoli
      { lat: 18.7480, lng: 73.4380 },
      { lat: 18.6700, lng: 73.7000 },
      { lat: 18.5204, lng: 73.8567 },
    ],
    warnings: ['Frequent town crossings between Khopoli and Lonavala.'],
  },
  {
    id: 'bom-pnq-tamhini',
    corridorKey: 'mumbai-pune',
    name: 'Mulshi – Tamhini Ghat Alt',
    variant: 'alternative',
    origin: 'Mumbai',
    destination: 'Pune',
    highway: 'NH66 → SH60',
    region: 'Maharashtra',
    distanceKm: 184,
    baseDurationMin: 235,
    currentDurationMin: 245,
    currentCongestion: 'low',
    tollEstimateInr: 120,
    surfaceNote: 'Scenic Western Ghats bypass; avoid night driving in poor visibility.',
    coordinates: [
      { lat: 19.0760, lng: 72.8777 },
      { lat: 18.7300, lng: 73.0900 },
      { lat: 18.4500, lng: 73.4200 },
      { lat: 18.5000, lng: 73.6000 },
      { lat: 18.5204, lng: 73.8567 },
    ],
    warnings: ['Narrow ghat hairpins; not ideal for late-night emergencies.'],
  },

  // 4. Delhi -> Jaipur
  {
    id: 'del-jai-nh48',
    corridorKey: 'delhi-jaipur',
    name: 'NH48 via Gurugram & Behror',
    variant: 'fastest',
    origin: 'Delhi',
    destination: 'Jaipur',
    highway: 'NH48',
    region: 'Delhi NCR · Haryana · Rajasthan',
    distanceKm: 268,
    baseDurationMin: 255,
    currentDurationMin: 294,
    currentCongestion: 'high',
    tollEstimateInr: 415,
    surfaceNote: 'High-volume industrial corridor; Manesar–Dharuhera slows sharply after 5:30 PM.',
    coordinates: [
      { lat: 28.6139, lng: 77.2090 },
      { lat: 28.4595, lng: 77.0266 }, // Gurugram
      { lat: 28.1800, lng: 76.6200 }, // Dharuhera / Rewari
      { lat: 27.8880, lng: 76.2800 }, // Behror
      { lat: 27.5500, lng: 76.0200 }, // Kotputli
      { lat: 26.9124, lng: 75.7873 }, // Jaipur
    ],
    warnings: ['Heavy freight lane occupancy between Kherki Daula and Manesar on weekday evenings.'],
  },
  {
    id: 'del-jai-dmexp',
    corridorKey: 'delhi-jaipur',
    name: 'Delhi–Mumbai Expressway (NE4)',
    variant: 'least_congested',
    origin: 'Delhi',
    destination: 'Jaipur',
    highway: 'NE4 → Dausa Link',
    region: 'Delhi NCR · Haryana · Rajasthan',
    distanceKm: 282,
    baseDurationMin: 215,
    currentDurationMin: 224,
    currentCongestion: 'low',
    tollEstimateInr: 585,
    surfaceNote: '8-lane access-controlled expressway via Sohna & Dausa with very predictable travel times.',
    coordinates: [
      { lat: 28.6139, lng: 77.2090 },
      { lat: 28.2480, lng: 77.0650 }, // Sohna
      { lat: 27.7900, lng: 76.9200 }, // Alwar exit
      { lat: 26.8932, lng: 76.3375 }, // Dausa
      { lat: 26.9124, lng: 75.7873 }, // Jaipur
    ],
    warnings: ['Higher toll but saves 45–70 min during weekday peak departure windows.'],
  },
  {
    id: 'del-jai-alwar',
    corridorKey: 'delhi-jaipur',
    name: 'Bhiwadi – Alwar – Sariska Link',
    variant: 'alternative',
    origin: 'Delhi',
    destination: 'Jaipur',
    highway: 'NH919 → SH14',
    region: 'Haryana · Rajasthan',
    distanceKm: 295,
    baseDurationMin: 310,
    currentDurationMin: 325,
    currentCongestion: 'moderate',
    tollEstimateInr: 180,
    surfaceNote: 'Secondary corridor useful when major incidents close NH48.',
    coordinates: [
      { lat: 28.6139, lng: 77.2090 },
      { lat: 28.2100, lng: 76.8600 },
      { lat: 27.5530, lng: 76.6346 }, // Alwar
      { lat: 27.3100, lng: 76.2900 },
      { lat: 26.9124, lng: 75.7873 },
    ],
    warnings: ['Night wildlife speed limits near Sariska reserve boundary.'],
  },

  // 5. Kolkata -> Digha
  {
    id: 'ccu-dga-nh116b',
    corridorKey: 'kolkata-digha',
    name: 'NH16 → NH116B via Kolaghat',
    variant: 'fastest',
    origin: 'Kolkata',
    destination: 'Digha',
    highway: 'NH16 · NH116B',
    region: 'West Bengal',
    distanceKm: 184,
    baseDurationMin: 245,
    currentDurationMin: 268,
    currentCongestion: 'moderate',
    tollEstimateInr: 210,
    surfaceNote: 'Widest coastal corridor; Kolaghat bridge & Nandakumar junction see weekend peaks.',
    coordinates: [
      { lat: 22.5726, lng: 88.3639 },
      { lat: 22.4300, lng: 87.8700 }, // Kolaghat
      { lat: 22.1900, lng: 87.9000 }, // Nandakumar
      { lat: 21.7780, lng: 87.7450 }, // Contai
      { lat: 21.6270, lng: 87.5150 }, // Digha
    ],
    warnings: ['Heavy Friday evening & Saturday morning tourist outflow from Vidyasagar Setu.'],
  },
  {
    id: 'ccu-dga-mecheda',
    corridorKey: 'kolkata-digha',
    name: 'Mecheda – Tamluk Bypass',
    variant: 'least_congested',
    origin: 'Kolkata',
    destination: 'Digha',
    highway: 'NH16 → SH4',
    region: 'West Bengal',
    distanceKm: 196,
    baseDurationMin: 260,
    currentDurationMin: 266,
    currentCongestion: 'low',
    tollEstimateInr: 210,
    surfaceNote: 'Avoids town congestion near Nandakumar market.',
    coordinates: [
      { lat: 22.5726, lng: 88.3639 },
      { lat: 22.4100, lng: 87.8500 },
      { lat: 22.2900, lng: 87.9200 },
      { lat: 21.9500, lng: 87.6800 },
      { lat: 21.6270, lng: 87.5150 },
    ],
    warnings: ['Verify coastal weather advisories before departure.'],
  },
  {
    id: 'ccu-dga-egra',
    corridorKey: 'kolkata-digha',
    name: 'Kharagpur – Egra Inland Alt',
    variant: 'alternative',
    origin: 'Kolkata',
    destination: 'Digha',
    highway: 'NH16 → SH5',
    region: 'West Bengal',
    distanceKm: 218,
    baseDurationMin: 295,
    currentDurationMin: 302,
    currentCongestion: 'low',
    tollEstimateInr: 260,
    surfaceNote: 'Inland backup route when NH116B experiences flooding or heavy blockages.',
    coordinates: [
      { lat: 22.5726, lng: 88.3639 },
      { lat: 22.3460, lng: 87.2320 },
      { lat: 21.9010, lng: 87.5370 },
      { lat: 21.6270, lng: 87.5150 },
    ],
    warnings: ['Adds 34 km; best reserved as disruption contingency.'],
  },
];

export const TIME_SLOTS = [
  '06:00', '07:30', '09:00', '10:30', '12:00', '13:30',
  '15:00', '16:30', '17:30', '18:30', '19:30', '20:30', '22:00',
];

function seededNoise(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000; // 0..1
}

function classifyCongestion(delayRatio: number): CongestionLevel {
  if (delayRatio < 0.12) return 'low';
  if (delayRatio < 0.28) return 'moderate';
  if (delayRatio < 0.45) return 'high';
  return 'severe';
}

function weekdayMultiplier(slot: string, isWeekend: boolean, corridorKey: string): number {
  const [h, m] = slot.split(':').map(Number);
  const hour = h + m / 60;

  if (isWeekend) {
    // Weekend leisure pattern: morning outbound 8-11 & Sunday afternoon return
    if (corridorKey === 'bengaluru-mysuru' || corridorKey === 'kolkata-digha') {
      if (hour >= 7.5 && hour <= 10.5) return 1.32;
      if (hour >= 16.5 && hour <= 20.0) return 1.26;
      return 1.07;
    }
    if (hour >= 10 && hour <= 13) return 1.2;
    if (hour >= 17 && hour <= 19.5) return 1.16;
    return 1.04;
  }

  // Weekday commuter + freight exit pattern (clearly distinct from weekend!)
  if (hour >= 8 && hour <= 10) return 1.28;
  if (hour >= 17 && hour <= 17.75) return 1.20;
  if (hour >= 18 && hour <= 19.1) return corridorKey === 'guwahati-shillong' ? 1.44 : 1.42;
  if (hour >= 19.2 && hour <= 20.1) return 1.24;
  if (hour >= 20.2 && hour <= 22) return 1.09;
  if (hour >= 6 && hour <= 7.5) return 1.06;
  return 1.12;
}

const WEATHER_OPTIONS_BY_CORRIDOR: Record<string, string[]> = {
  'guwahati-shillong': ['Partly cloudy', 'Light mist (Umiam)', 'Overcast', 'Light drizzle'],
  'bengaluru-mysuru': ['Clear', 'Partly cloudy', 'Scattered showers', 'Clear'],
  'mumbai-pune': ['Humid / hazy', 'Partly cloudy', 'Light rain (ghat)', 'Clear'],
  'delhi-jaipur': ['Haze', 'Clear', 'Mild fog (AM)', 'Partly cloudy'],
  'kolkata-digha': ['Warm & humid', 'Coastal breeze', 'Overcast', 'Partly cloudy'],
};

let cachedObservations: TrafficObservation[] | null = null;

/**
 * Generates a realistic, deterministic 14-day historical window (including full prior 7 days
 * plus comparable prior weekday/weekend samples) so weekday vs weekend analytics are statistically grounded.
 */
export function getDemoTrafficObservations(): TrafficObservation[] {
  if (cachedObservations) return cachedObservations;

  const obs: TrafficObservation[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (const route of ROAD_ROUTES) {
    const weathers = WEATHER_OPTIONS_BY_CORRIDOR[route.corridorKey] || ['Clear', 'Partly cloudy'];
    const variantDampener =
      route.variant === 'fastest' ? 1.0 : route.variant === 'least_congested' ? 0.62 : 0.72;

    for (let daysAgo = 1; daysAgo <= 14; daysAgo++) {
      const d = new Date(today);
      d.setDate(today.getDate() - daysAgo);
      const dow = d.getDay();
      const isWeekend = dow === 0 || dow === 6;
      const dateStr = d.toISOString().slice(0, 10);

      // Friday evening slightly heavier, Monday morning sharper
      const dayFactor = dow === 5 ? 1.09 : dow === 1 ? 1.05 : dow === 0 ? 0.98 : 1.0;

      for (const slot of TIME_SLOTS) {
        const rawMult = weekdayMultiplier(slot, isWeekend, route.corridorKey);
        const excess = (rawMult - 1) * variantDampener * dayFactor;
        const noise = (seededNoise(`${route.id}-${dateStr}-${slot}`) - 0.45) * 0.14;
        const totalMult = Math.max(1.0, 1 + excess + noise);

        // Weather bump if drizzle/rain/mist
        const weatherIdx = Math.floor(seededNoise(`wx-${route.corridorKey}-${dateStr}-${slot}`) * weathers.length);
        const weather = weathers[weatherIdx];
        const weatherPenalty =
          weather.includes('rain') || weather.includes('drizzle') || weather.includes('showers')
            ? 0.08
            : weather.includes('mist') || weather.includes('fog')
              ? 0.06
              : 0;

        const durationMin = Math.round(route.baseDurationMin * (totalMult + weatherPenalty));
        const delayMin = Math.max(0, durationMin - route.baseDurationMin);
        const avgSpeedKmh = Number((route.distanceKm / (durationMin / 60)).toFixed(1));
        const congestionLevel = classifyCongestion(delayMin / route.baseDurationMin);

        obs.push({
          routeId: route.id,
          observedDate: dateStr,
          dayOfWeek: dow,
          dayName: DAY_NAMES[dow],
          isWeekend,
          timeSlot: slot,
          avgSpeedKmh,
          durationMin,
          congestionLevel,
          delayMin,
          weather,
          provenance: 'demo',
        });
      }
    }
  }

  cachedObservations = obs;
  return obs;
}

export function getDemoRoadLocations(): Array<{ name: string; region: string; type: 'city' }> {
  const seen = new Set<string>();
  const out: Array<{ name: string; region: string; type: 'city' }> = [];
  for (const r of ROAD_ROUTES) {
    if (!seen.has(r.origin)) {
      seen.add(r.origin);
      out.push({ name: r.origin, region: r.region.split('·')[0].trim(), type: 'city' });
    }
    if (!seen.has(r.destination)) {
      seen.add(r.destination);
      out.push({ name: r.destination, region: r.region.split('·').pop()!.trim(), type: 'city' });
    }
  }
  return out;
}
