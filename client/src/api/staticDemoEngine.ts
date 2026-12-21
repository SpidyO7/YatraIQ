import type {
  CongestionLevel,
  DepartureWindowOption,
  EmergencyAlternativeOption,
  EmergencySearchResponse,
  ProviderStatus,
  RailwayDisruption,
  RoadRoute,
  SavedTrip,
  Station,
  TrafficAnalysis,
  Train,
  TrainPerformance,
  TrainRunningRecord,
  TrainSummary,
  TravelAlert,
  UserProfile,
} from '../types';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIME_SLOTS = [
  '06:00', '07:30', '09:00', '10:30', '12:00', '13:30',
  '15:00', '16:30', '17:30', '18:30', '19:30', '20:30', '22:00',
];

function hashUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

function hhmmToMin(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minToHHMM(total: number): string {
  const w = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(w / 60)).padStart(2, '0')}:${String(w % 60).padStart(2, '0')}`;
}

function fmt12h(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suf = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suf}`;
}

function classifyCong(ratio: number): CongestionLevel {
  if (ratio < 0.12) return 'low';
  if (ratio < 0.28) return 'moderate';
  if (ratio < 0.45) return 'high';
  return 'severe';
}

const ROAD_ROUTES: RoadRoute[] = [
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
      { lat: 26.1445, lng: 91.7362 },
      { lat: 26.1032, lng: 91.8350 },
      { lat: 25.9985, lng: 91.8620 },
      { lat: 25.9012, lng: 91.8830 },
      { lat: 25.7640, lng: 91.9012 },
      { lat: 25.6751, lng: 91.9001 },
      { lat: 25.5788, lng: 91.8933 },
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
      { lat: 25.7890, lng: 91.9460 },
      { lat: 25.7025, lng: 91.9765 },
      { lat: 25.6220, lng: 91.9480 },
      { lat: 25.5788, lng: 91.8933 },
    ],
    warnings: ['Adds 14 km total distance but typically saves 15–25 min during evening peak ingress into Shillong.'],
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
      { lat: 26.1180, lng: 91.9640 },
      { lat: 25.9890, lng: 91.9910 },
      { lat: 25.8450, lng: 91.9720 },
      { lat: 25.7440, lng: 91.9300 },
      { lat: 25.5788, lng: 91.8933 },
    ],
    warnings: ['Limited street lighting past 6:30 PM on single-lane hill connectors.'],
  },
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
      { lat: 12.9050, lng: 77.4820 },
      { lat: 12.7150, lng: 77.2810 },
      { lat: 12.5218, lng: 76.8951 },
      { lat: 12.4237, lng: 76.6829 },
      { lat: 12.2958, lng: 76.6394 },
    ],
    warnings: ['High weekend outbound surge on Saturdays 7:00 AM – 10:30 AM and Sundays 4:30 PM – 8:30 PM.'],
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
      { lat: 12.5462, lng: 77.4199 },
      { lat: 12.3850, lng: 77.0580 },
      { lat: 12.2958, lng: 76.6394 },
    ],
    warnings: ['Speed breakers near town limits; ideal bypass if NH275 has toll-plaza queues.'],
  },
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
      { lat: 18.8800, lng: 73.1750 },
      { lat: 18.7557, lng: 73.4091 },
      { lat: 18.5204, lng: 73.8567 },
    ],
    warnings: ['Peak weekday outbound congestion near Kalamboli & Khalapur toll plazas (6:00 PM – 8:30 PM).'],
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
      { lat: 18.9900, lng: 73.1150 },
      { lat: 18.7860, lng: 73.3460 },
      { lat: 18.5204, lng: 73.8567 },
    ],
    warnings: ['Frequent town crossings between Khopoli and Lonavala.'],
  },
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
      { lat: 28.4595, lng: 77.0266 },
      { lat: 28.1800, lng: 76.6200 },
      { lat: 27.8880, lng: 76.2800 },
      { lat: 26.9124, lng: 75.7873 },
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
      { lat: 28.2480, lng: 77.0650 },
      { lat: 27.7900, lng: 76.9200 },
      { lat: 26.8932, lng: 76.3375 },
      { lat: 26.9124, lng: 75.7873 },
    ],
    warnings: ['Higher toll but saves 45–70 min during weekday peak departure windows.'],
  },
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
      { lat: 22.4300, lng: 87.8700 },
      { lat: 22.1900, lng: 87.9000 },
      { lat: 21.7780, lng: 87.7450 },
      { lat: 21.6270, lng: 87.5150 },
    ],
    warnings: ['Heavy Friday evening & Saturday morning tourist outflow from Vidyasagar Setu.'],
  },
];

const STATIONS: Station[] = [
  { code: 'GHY', name: 'Guwahati', city: 'Guwahati', state: 'Assam', zone: 'NFR', lat: 26.1819, lng: 91.7509, isJunction: true, platforms: 7 },
  { code: 'NBQ', name: 'New Bongaigaon Jn', city: 'Bongaigaon', state: 'Assam', zone: 'NFR', lat: 26.4730, lng: 90.5450, isJunction: true, platforms: 5 },
  { code: 'NJP', name: 'New Jalpaiguri', city: 'Siliguri', state: 'West Bengal', zone: 'NFR', lat: 26.6820, lng: 88.4410, isJunction: true, platforms: 8 },
  { code: 'MLDT', name: 'Malda Town', city: 'Malda', state: 'West Bengal', zone: 'ER', lat: 25.0020, lng: 88.1410, isJunction: true, platforms: 7 },
  { code: 'HWH', name: 'Howrah Jn', city: 'Kolkata', state: 'West Bengal', zone: 'ER', lat: 22.5839, lng: 88.3426, isJunction: true, platforms: 23 },
  { code: 'NDLS', name: 'New Delhi', city: 'New Delhi', state: 'Delhi', zone: 'NR', lat: 28.6429, lng: 77.2191, isJunction: true, platforms: 16 },
  { code: 'CNB', name: 'Kanpur Central', city: 'Kanpur', state: 'Uttar Pradesh', zone: 'NCR', lat: 26.4539, lng: 80.3510, isJunction: true, platforms: 10 },
  { code: 'PRYJ', name: 'Prayagraj Jn', city: 'Prayagraj', state: 'Uttar Pradesh', zone: 'NCR', lat: 25.4460, lng: 81.8270, isJunction: true, platforms: 10 },
  { code: 'DDU', name: 'Pt. DD Upadhyaya Jn', city: 'Mughalsarai', state: 'Uttar Pradesh', zone: 'ECR', lat: 25.2797, lng: 83.1200, isJunction: true, platforms: 8 },
  { code: 'PNBE', name: 'Patna Jn', city: 'Patna', state: 'Bihar', zone: 'ECR', lat: 25.6033, lng: 85.1376, isJunction: true, platforms: 10 },
  { code: 'ASN', name: 'Asansol Jn', city: 'Asansol', state: 'West Bengal', zone: 'ER', lat: 23.6920, lng: 86.9760, isJunction: true, platforms: 7 },
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', zone: 'WR', lat: 18.9696, lng: 72.8193, isJunction: true, platforms: 9 },
  { code: 'KYN', name: 'Kalyan Jn', city: 'Kalyan', state: 'Maharashtra', zone: 'CR', lat: 19.2350, lng: 73.1305, isJunction: true, platforms: 8 },
  { code: 'PUNE', name: 'Pune Jn', city: 'Pune', state: 'Maharashtra', zone: 'CR', lat: 18.5289, lng: 73.8745, isJunction: true, platforms: 6 },
  { code: 'SBC', name: 'KSR Bengaluru', city: 'Bengaluru', state: 'Karnataka', zone: 'SWR', lat: 12.9781, lng: 77.5696, isJunction: true, platforms: 10 },
  { code: 'MYS', name: 'Mysuru Jn', city: 'Mysuru', state: 'Karnataka', zone: 'SWR', lat: 12.3161, lng: 76.6458, isJunction: true, platforms: 6 },
  { code: 'JTJ', name: 'Jolarpettai Jn', city: 'Jolarpettai', state: 'Tamil Nadu', zone: 'SR', lat: 12.5670, lng: 78.5730, isJunction: true, platforms: 5 },
  { code: 'KPD', name: 'Katpadi Jn', city: 'Vellore', state: 'Tamil Nadu', zone: 'SR', lat: 12.9718, lng: 79.1384, isJunction: true, platforms: 5 },
  { code: 'MAS', name: 'MGR Chennai Central', city: 'Chennai', state: 'Tamil Nadu', zone: 'SR', lat: 13.0827, lng: 80.2750, isJunction: true, platforms: 12 },
];

const STATION_MAP = new Map(STATIONS.map((s) => [s.code, s]));
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const TRAINS: Train[] = [
  {
    trainNumber: '12346', trainName: 'Saraighat Express', trainType: 'Superfast',
    originCode: 'GHY', destinationCode: 'HWH', runningDays: ALL_DAYS, classes: ['SL', '3A', '2A', '1A'],
    totalDistanceKm: 988, avgSpeedKmh: 58.2,
    stops: [
      { stationCode: 'GHY', stationName: 'Guwahati', arrival: null, departure: '12:20', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'NBQ', stationName: 'New Bongaigaon Jn', arrival: '15:05', departure: '15:15', haltMin: 10, day: 1, distanceKm: 158 },
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: '19:15', departure: '19:25', haltMin: 10, day: 1, distanceKm: 407 },
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: '23:10', departure: '23:20', haltMin: 10, day: 1, distanceKm: 641 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '05:15', departure: null, haltMin: 0, day: 2, distanceKm: 988 },
    ],
  },
  {
    trainNumber: '12508', trainName: 'Aronai Superfast', trainType: 'Superfast',
    originCode: 'GHY', destinationCode: 'HWH', runningDays: ALL_DAYS, classes: ['SL', '3A', '2A'],
    totalDistanceKm: 988, avgSpeedKmh: 54.0,
    stops: [
      { stationCode: 'GHY', stationName: 'Guwahati', arrival: null, departure: '06:15', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'NBQ', stationName: 'New Bongaigaon Jn', arrival: '09:15', departure: '09:25', haltMin: 10, day: 1, distanceKm: 158 },
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: '13:30', departure: '13:45', haltMin: 15, day: 1, distanceKm: 407 },
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: '17:50', departure: '18:00', haltMin: 10, day: 1, distanceKm: 641 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '00:25', departure: null, haltMin: 0, day: 2, distanceKm: 988 },
    ],
  },
  {
    trainNumber: '22302', trainName: 'NJP–Howrah Vande Bharat', trainType: 'Vande Bharat',
    originCode: 'NJP', destinationCode: 'HWH', runningDays: [0, 1, 2, 4, 5, 6], classes: ['CC', 'EC'],
    totalDistanceKm: 561, avgSpeedKmh: 76.5,
    stops: [
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: null, departure: '15:05', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: '18:00', departure: '18:03', haltMin: 3, day: 1, distanceKm: 234 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '22:35', departure: null, haltMin: 0, day: 1, distanceKm: 561 },
    ],
  },
  {
    trainNumber: '20504', trainName: 'GHY–NDLS Rajdhani Express', trainType: 'Rajdhani',
    originCode: 'GHY', destinationCode: 'NDLS', runningDays: [1, 3, 5, 6], classes: ['3A', '2A', '1A'],
    totalDistanceKm: 1924, avgSpeedKmh: 71.2,
    stops: [
      { stationCode: 'GHY', stationName: 'Guwahati', arrival: null, departure: '05:55', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'NBQ', stationName: 'New Bongaigaon Jn', arrival: '08:20', departure: '08:25', haltMin: 5, day: 1, distanceKm: 158 },
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: '12:25', departure: '12:35', haltMin: 10, day: 1, distanceKm: 407 },
      { stationCode: 'PNBE', stationName: 'Patna Jn', arrival: '20:40', departure: '20:50', haltMin: 10, day: 1, distanceKm: 932 },
      { stationCode: 'DDU', stationName: 'Pt. DD Upadhyaya Jn', arrival: '23:55', departure: '00:05', haltMin: 10, day: 2, distanceKm: 1144 },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', arrival: '02:05', departure: '02:10', haltMin: 5, day: 2, distanceKm: 1296 },
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrival: '04:25', departure: '04:30', haltMin: 5, day: 2, distanceKm: 1490 },
      { stationCode: 'NDLS', stationName: 'New Delhi', arrival: '10:05', departure: null, haltMin: 0, day: 2, distanceKm: 1924 },
    ],
  },
  {
    trainNumber: '12302', trainName: 'Howrah Rajdhani Express', trainType: 'Rajdhani',
    originCode: 'NDLS', destinationCode: 'HWH', runningDays: ALL_DAYS, classes: ['3A', '2A', '1A'],
    totalDistanceKm: 1451, avgSpeedKmh: 84.8,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrival: null, departure: '16:50', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrival: '21:32', departure: '21:37', haltMin: 5, day: 1, distanceKm: 441 },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', arrival: '23:43', departure: '23:45', haltMin: 2, day: 1, distanceKm: 635 },
      { stationCode: 'DDU', stationName: 'Pt. DD Upadhyaya Jn', arrival: '01:40', departure: '01:50', haltMin: 10, day: 2, distanceKm: 787 },
      { stationCode: 'ASN', stationName: 'Asansol Jn', arrival: '07:10', departure: '07:12', haltMin: 2, day: 2, distanceKm: 1251 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '09:55', departure: null, haltMin: 0, day: 2, distanceKm: 1451 },
    ],
  },
  {
    trainNumber: '12310', trainName: 'Tejas Rajdhani (Patna)', trainType: 'Rajdhani',
    originCode: 'NDLS', destinationCode: 'PNBE', runningDays: ALL_DAYS, classes: ['3A', '2A', '1A'],
    totalDistanceKm: 1001, avgSpeedKmh: 82.0,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrival: null, departure: '17:10', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrival: '21:55', departure: '22:00', haltMin: 5, day: 1, distanceKm: 441 },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', arrival: '00:10', departure: '00:12', haltMin: 2, day: 2, distanceKm: 635 },
      { stationCode: 'DDU', stationName: 'Pt. DD Upadhyaya Jn', arrival: '02:15', departure: '02:25', haltMin: 10, day: 2, distanceKm: 787 },
      { stationCode: 'PNBE', stationName: 'Patna Jn', arrival: '05:15', departure: null, haltMin: 0, day: 2, distanceKm: 1001 },
    ],
  },
  {
    trainNumber: '22348', trainName: 'Patna–Howrah Vande Bharat', trainType: 'Vande Bharat',
    originCode: 'PNBE', destinationCode: 'HWH', runningDays: [0, 1, 2, 4, 5, 6], classes: ['CC', 'EC'],
    totalDistanceKm: 535, avgSpeedKmh: 78.9,
    stops: [
      { stationCode: 'PNBE', stationName: 'Patna Jn', arrival: null, departure: '08:00', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'ASN', stationName: 'Asansol Jn', arrival: '12:15', departure: '12:17', haltMin: 2, day: 1, distanceKm: 335 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '14:35', departure: null, haltMin: 0, day: 1, distanceKm: 535 },
    ],
  },
  {
    trainNumber: '12314', trainName: 'Sealdah Rajdhani Express', trainType: 'Rajdhani',
    originCode: 'CNB', destinationCode: 'HWH', runningDays: ALL_DAYS, classes: ['3A', '2A', '1A'],
    totalDistanceKm: 1010, avgSpeedKmh: 81.2,
    stops: [
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrival: null, departure: '23:10', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', arrival: '01:20', departure: '01:22', haltMin: 2, day: 2, distanceKm: 194 },
      { stationCode: 'DDU', stationName: 'Pt. DD Upadhyaya Jn', arrival: '03:35', departure: '03:45', haltMin: 10, day: 2, distanceKm: 346 },
      { stationCode: 'ASN', stationName: 'Asansol Jn', arrival: '08:50', departure: '08:52', haltMin: 2, day: 2, distanceKm: 810 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '11:35', departure: null, haltMin: 0, day: 2, distanceKm: 1010 },
    ],
  },
  {
    trainNumber: '12008', trainName: 'MYS–MAS Shatabdi Express', trainType: 'Shatabdi',
    originCode: 'MYS', destinationCode: 'MAS', runningDays: [0, 1, 2, 4, 5, 6], classes: ['CC', 'EC'],
    totalDistanceKm: 500, avgSpeedKmh: 71.4,
    stops: [
      { stationCode: 'MYS', stationName: 'Mysuru Jn', arrival: null, departure: '14:15', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'SBC', stationName: 'KSR Bengaluru', arrival: '16:15', departure: '16:20', haltMin: 5, day: 1, distanceKm: 139 },
      { stationCode: 'KPD', stationName: 'Katpadi Jn', arrival: '19:23', departure: '19:25', haltMin: 2, day: 1, distanceKm: 370 },
      { stationCode: 'MAS', stationName: 'MGR Chennai Central', arrival: '21:25', departure: null, haltMin: 0, day: 1, distanceKm: 500 },
    ],
  },
  {
    trainNumber: '20607', trainName: 'MAS–MYS Vande Bharat', trainType: 'Vande Bharat',
    originCode: 'SBC', destinationCode: 'MAS', runningDays: [0, 1, 2, 4, 5, 6], classes: ['CC', 'EC'],
    totalDistanceKm: 361, avgSpeedKmh: 82.0,
    stops: [
      { stationCode: 'SBC', stationName: 'KSR Bengaluru', arrival: null, departure: '17:50', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'KPD', stationName: 'Katpadi Jn', arrival: '20:28', departure: '20:30', haltMin: 2, day: 1, distanceKm: 231 },
      { stationCode: 'MAS', stationName: 'MGR Chennai Central', arrival: '22:15', departure: null, haltMin: 0, day: 1, distanceKm: 361 },
    ],
  },
  {
    trainNumber: '12127', trainName: 'Intercity Express', trainType: 'Superfast',
    originCode: 'MMCT', destinationCode: 'PUNE', runningDays: ALL_DAYS, classes: ['2S', 'CC'],
    totalDistanceKm: 192, avgSpeedKmh: 59.0,
    stops: [
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrival: null, departure: '06:40', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'KYN', stationName: 'Kalyan Jn', arrival: '07:35', departure: '07:38', haltMin: 3, day: 1, distanceKm: 54 },
      { stationCode: 'PUNE', stationName: 'Pune Jn', arrival: '09:57', departure: null, haltMin: 0, day: 1, distanceKm: 192 },
    ],
  },
  {
    trainNumber: '12123', trainName: 'Deccan Queen', trainType: 'Superfast',
    originCode: 'MMCT', destinationCode: 'PUNE', runningDays: ALL_DAYS, classes: ['2S', 'CC', 'EC'],
    totalDistanceKm: 192, avgSpeedKmh: 58.5,
    stops: [
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrival: null, departure: '17:10', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'KYN', stationName: 'Kalyan Jn', arrival: '18:05', departure: '18:08', haltMin: 3, day: 1, distanceKm: 54 },
      { stationCode: 'PUNE', stationName: 'Pune Jn', arrival: '20:25', departure: null, haltMin: 0, day: 1, distanceKm: 192 },
    ],
  },
];

const DELAY_PROFILES: Record<string, { base: number; spread: number; divert?: number }> = {
  '12346': { base: 42, spread: 34, divert: 2 },
  '12508': { base: 28, spread: 22 },
  '22302': { base: 8, spread: 10 },
  '20504': { base: 18, spread: 18 },
  '12302': { base: 26, spread: 29 },
  '12310': { base: 14, spread: 14 },
  '22348': { base: 7, spread: 9 },
  '12314': { base: 19, spread: 16 },
  '12008': { base: 10, spread: 11 },
  '20607': { base: 5, spread: 7 },
  '12127': { base: 11, spread: 10 },
  '12123': { base: 9, spread: 9 },
};

function getDisruptionsList(): RailwayDisruption[] {
  const now = Date.now();
  const ha = (h: number) => new Date(now - h * 3600_000).toISOString();
  const hf = (h: number) => new Date(now + h * 3600_000).toISOString();
  return [
    {
      id: 'dis-nfr-nbq-01', category: 'engineering_block', severity: 'high',
      title: 'Scheduled Engineering Block · NBQ–NJP Section',
      affectedSection: 'New Bongaigaon (NBQ) – New Jalpaiguri (NJP)',
      affectedStations: ['NBQ', 'NJP'], affectedTrains: ['12346'],
      validFrom: ha(4), validUntil: hf(36),
      passengerImpact: 'Expected delays of 45–95 min on down mail/express services. Connecting passengers toward Howrah should consider switching at NJP.',
      recommendation: 'Check official NTES live running status before boarding.',
      sourceName: 'Demo Sample Notice (Not Live NTES)',
      sourceUrl: 'https://enquiry.indianrail.gov.in/', lastUpdated: ha(1), isDemo: true,
    },
    {
      id: 'dis-ncr-cnb-02', category: 'single_line_working', severity: 'critical',
      title: 'Single-Line Working & Reschedule · CNB–PRYJ',
      affectedSection: 'Kanpur Central (CNB) – Prayagraj Jn (PRYJ)',
      affectedStations: ['CNB', 'PRYJ'], affectedTrains: ['12302'],
      validFrom: ha(2), validUntil: hf(18),
      passengerImpact: 'Throughput reduced across eastbound trunk line. High-priority Rajdhani services may incur 60–110 min hold delays.',
      recommendation: 'Evaluate interchange options via CNB, PRYJ, or PNBE before departure.',
      sourceName: 'Demo Sample Notice (Not Live NTES)',
      sourceUrl: 'https://enquiry.indianrail.gov.in/', lastUpdated: ha(0.5), isDemo: true,
    },
  ];
}

function multForSlot(slot: string, isWeekend: boolean, corridorKey: string): number {
  const h = hhmmToMin(slot) / 60;
  if (isWeekend) {
    if (corridorKey === 'bengaluru-mysuru' || corridorKey === 'kolkata-digha') {
      if (h >= 7.5 && h <= 10.5) return 1.32;
      if (h >= 16.5 && h <= 20) return 1.26;
      return 1.07;
    }
    if (h >= 10 && h <= 13) return 1.2;
    if (h >= 17 && h <= 19.5) return 1.16;
    return 1.04;
  }
  if (h >= 8 && h <= 10) return 1.28;
  if (h >= 17 && h <= 17.75) return 1.2;
  if (h >= 18 && h <= 19.1) return corridorKey === 'guwahati-shillong' ? 1.44 : 1.42;
  if (h >= 19.2 && h <= 20.1) return 1.24;
  if (h >= 20.2 && h <= 22) return 1.09;
  return 1.08;
}

function buildTrafficAnalysis(routeId: string, date?: string, time?: string): TrafficAnalysis {
  const route = ROAD_ROUTES.find((r) => r.id === routeId) || ROAD_ROUTES[0];
  const alternatives = ROAD_ROUTES.filter((r) => r.corridorKey === route.corridorKey && r.id !== route.id);
  const dateStr = date || new Date().toISOString().slice(0, 10);
  const timeStr = time || '18:30';
  const dow = new Date(`${dateStr}T12:00:00`).getDay();
  const isWeekend = dow === 0 || dow === 6;
  const damp = route.variant === 'fastest' ? 1.0 : route.variant === 'least_congested' ? 0.62 : 0.72;

  const estDur = (slot: string, wknd: boolean) => {
    const excess = (multForSlot(slot, wknd, route.corridorKey) - 1) * damp;
    return Math.round(route.baseDurationMin * (1 + excess));
  };

  const predDur = estDur(timeStr, isWeekend);
  const predDelay = Math.max(0, predDur - route.baseDurationMin);
  const windows: DepartureWindowOption[] = [-120, -60, 0, 60, 120].map((off) => {
    const s = minToHHMM(hhmmToMin(timeStr) + off);
    const d = estDur(s, isWeekend);
    const del = Math.max(0, d - route.baseDurationMin);
    return {
      timeSlot: s,
      label: fmt12h(s),
      predictedDurationMin: d,
      predictedDelayMin: del,
      congestionLevel: classifyCong(del / route.baseDurationMin),
      confidencePct: 84,
      isSelected: off === 0,
      isRecommended: false,
      deltaFromSelectedMin: d - predDur,
    };
  });
  windows.reduce((best, w) => (w.predictedDurationMin < best.predictedDurationMin ? w : best)).isRecommended = true;

  const today = new Date();
  const sevenDayTrend = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() - (7 - i) * 86400_000);
    const ds = d.toISOString().slice(0, 10);
    const we = d.getDay() === 0 || d.getDay() === 6;
    const dur = Math.round(estDur(timeStr, we) * (0.94 + hashUnit(`${route.id}-${ds}`) * 0.14));
    const del = Math.max(0, dur - route.baseDurationMin);
    return {
      date: ds,
      label: `${DAY_NAMES[d.getDay()]} ${ds.slice(5)}`,
      dayName: DAY_NAMES[d.getDay()],
      isWeekend: we,
      durationMin: dur,
      delayMin: del,
      avgSpeedKmh: Number((route.distanceKm / (dur / 60)).toFixed(1)),
      congestionLevel: classifyCong(del / route.baseDurationMin),
      weather: we ? 'Partly cloudy' : 'Light mist / haze',
    };
  });

  const weekdayVsWeekend = TIME_SLOTS.map((slot) => {
    const wkd = estDur(slot, false);
    const wke = estDur(slot, true);
    return {
      timeSlot: slot,
      weekdayAvgMin: wkd,
      weekendAvgMin: wke,
      weekdayDelayMin: Math.max(0, wkd - route.baseDurationMin),
      weekendDelayMin: Math.max(0, wke - route.baseDurationMin),
    };
  });

  const relScore = Math.max(55, Math.min(96, Math.round(95 - (predDelay / route.baseDurationMin) * 48)));

  return {
    route,
    alternativeRoutes: alternatives,
    targetDate: dateStr,
    targetDayName: DAY_NAMES[dow],
    isWeekendTarget: isWeekend,
    targetTime: timeStr,
    currentConditions: {
      durationMin: route.currentDurationMin,
      delayMin: Math.max(0, route.currentDurationMin - route.baseDurationMin),
      avgSpeedKmh: Number((route.distanceKm / (route.currentDurationMin / 60)).toFixed(1)),
      congestionLevel: route.currentCongestion,
      weather: 'Partly cloudy (demo)',
      provenance: 'demo',
    },
    prediction: {
      durationMin: predDur,
      delayMin: predDelay,
      avgSpeedKmh: Number((route.distanceKm / (predDur / 60)).toFixed(1)),
      congestionLevel: classifyCong(predDelay / route.baseDurationMin),
      confidencePct: 86,
      sampleCount: isWeekend ? 4 : 10,
      comparedGroup: isWeekend ? `Comparable weekends near ${fmt12h(timeStr)}` : `Comparable weekdays near ${fmt12h(timeStr)}`,
      modelLabel: 'Static-host demo predictor (connect backend for full API)',
      provenance: 'predicted',
    },
    summary: {
      sevenDayAvgDurationMin: Math.round(sevenDayTrend.reduce((a, b) => a + b.durationMin, 0) / 7),
      sevenDayAvgDelayMin: Math.round(sevenDayTrend.reduce((a, b) => a + b.delayMin, 0) / 7),
      peakCongestionPeriod: isWeekend ? '10:00 AM – 12:30 PM' : '6:00 PM – 7:30 PM',
      reliabilityScore: relScore,
      reliabilityTier: relScore >= 80 ? 'Reliable' : relScore >= 62 ? 'Moderate' : 'Volatile',
    },
    sevenDayTrend,
    weekdayVsWeekend,
    departureWindows: windows,
    weatherForecast: {
      condition: 'Cool & light haze',
      temperatureC: 21,
      precipitationChancePct: 20,
      visibilityNote: 'Demo forecast — connect OpenWeather API for live conditions.',
      provenance: 'demo',
    },
    meta: {
      provenance: 'demo',
      source: 'YatraIQ Browser Demo Mode (Static Hosting)',
      isDemo: true,
      lastUpdated: new Date().toISOString(),
    },
  };
}

function getTrainHistory(train: Train): TrainRunningRecord[] {
  const p = DELAY_PROFILES[train.trainNumber] || { base: 15, spread: 14 };
  const sDep = train.stops[0].departure || '06:00';
  const sArr = train.stops[train.stops.length - 1].arrival || '18:00';
  const today = new Date();
  return Array.from({ length: 7 }, (_, idx) => {
    const i = 7 - idx;
    const d = new Date(today.getTime() - i * 86400_000);
    const ds = d.toISOString().slice(0, 10);
    const delayMin = Math.max(0, Math.round(p.base + (hashUnit(`${train.trainNumber}-${ds}`) - 0.4) * p.spread * 2));
    return {
      date: ds,
      dayName: DAY_NAMES[d.getDay()],
      scheduledDeparture: sDep,
      actualDeparture: minToHHMM(hhmmToMin(sDep) + Math.round(delayMin * 0.35)),
      scheduledArrival: sArr,
      actualArrival: minToHHMM(hhmmToMin(sArr) + delayMin),
      delayMin,
      cancelled: false,
      diverted: p.divert === i,
      statusNote: delayMin <= 15 ? 'On time (within 15m).' : `Delayed by ${delayMin}m (demo sample).`,
      provenance: 'demo',
    };
  });
}

function summarizeTrain(train: Train): TrainSummary {
  const history = getTrainHistory(train);
  const avgDelayMin = Math.round(history.reduce((a, b) => a + b.delayMin, 0) / history.length);
  const maxDelayMin = Math.max(...history.map((r) => r.delayMin));
  const otpPct = Math.round((history.filter((r) => r.delayMin <= 15).length / history.length) * 100);
  const diversions = history.filter((r) => r.diverted).length;
  const score = Math.max(30, Math.min(98, Math.round(100 - Math.min(45, avgDelayMin * 0.65) - diversions * 5)));
  const activeDisruptions = getDisruptionsList().filter((d) => d.affectedTrains.includes(train.trainNumber));
  return {
    train,
    metrics: {
      totalRuns: history.length,
      avgDelayMin,
      maxDelayMin,
      otpPct,
      cancellations: 0,
      diversions,
      reliabilityScore: score,
      reliabilityTier: score >= 80 ? 'Reliable' : score >= 60 ? 'Moderate' : 'Volatile',
      trendDirection: 'stable',
    },
    activeDisruptions,
  };
}

const LS_TRIPS = 'yatraiq_static_trips';
const LS_ALERTS = 'yatraiq_static_alerts';

function readTrips(): SavedTrip[] {
  try {
    const raw = localStorage.getItem(LS_TRIPS);
    if (raw) return JSON.parse(raw) as SavedTrip[];
  } catch {
    // ignore
  }
  const now = new Date().toISOString();
  return [
    {
      id: 'trip-demo-ghy-shl', userId: 'demo-user-01', tripType: 'road',
      title: 'Guwahati → Shillong Evening Drive', origin: 'Guwahati', destination: 'Shillong',
      referenceId: 'ghy-shl-nh6', departureTime: '18:30', status: 'monitoring',
      monitoringEnabled: true, estimatedDurationMin: 194, reliabilityScore: 71,
      createdAt: now, updatedAt: now,
    },
    {
      id: 'trip-demo-12346', userId: 'demo-user-01', tripType: 'train',
      title: '12346 Saraighat Express (GHY → HWH)', origin: 'GHY', destination: 'HWH',
      referenceId: '12346', status: 'disrupted', monitoringEnabled: true, reliabilityScore: 64,
      createdAt: now, updatedAt: now,
    },
  ];
}

function readAlerts(): TravelAlert[] {
  try {
    const raw = localStorage.getItem(LS_ALERTS);
    if (raw) return JSON.parse(raw) as TravelAlert[];
  } catch {
    // ignore
  }
  return [
    {
      id: 'alert-demo-1', severity: 'critical',
      title: 'Engineering Block affects 12346 Saraighat Express',
      message: 'NBQ–NJP block advisory (demo). Evaluate NJP interchange alternatives.',
      sourceLabel: 'Demo Sample Notice (Not Live NTES)',
      isRead: false, actionTarget: { page: 'emergency', refId: '12346' },
      createdAt: new Date(Date.now() - 40 * 60_000).toISOString(), isDemo: true,
    },
  ];
}

export const staticFallback = {
  getLocations: () => ({
    roadCities: Array.from(new Set(ROAD_ROUTES.flatMap((r) => [r.origin, r.destination]))).map((name) => ({
      name,
      region: 'India',
    })),
    roadCorridors: ROAD_ROUTES.filter((r) => r.variant === 'fastest').map((r) => ({
      corridorKey: r.corridorKey,
      routeId: r.id,
      origin: r.origin,
      destination: r.destination,
      highway: r.highway,
      distanceKm: r.distanceKm,
    })),
    stations: STATIONS,
  }),

  getRoadRoutes: () => ({ routes: ROAD_ROUTES }),
  getTrafficAnalysis: (routeId: string, date?: string, time?: string) => buildTrafficAnalysis(routeId, date, time),

  planJourney: (payload: {
    origin: string;
    destination: string;
    departureDate?: string;
    departureTime?: string;
    mode: 'road' | 'train';
    preference?: string;
  }) => {
    if (payload.mode === 'road') {
      const o = payload.origin.toLowerCase();
      const d = payload.destination.toLowerCase();
      const matches = ROAD_ROUTES.filter((r) => r.origin.toLowerCase().includes(o) && r.destination.toLowerCase().includes(d));
      const chosen = matches.find((r) => r.variant === payload.preference) || matches[0];
      if (!chosen) throw new Error(`No demo road corridor matched "${payload.origin} → ${payload.destination}".`);
      return { mode: 'road' as const, roadAnalysis: buildTrafficAnalysis(chosen.id, payload.departureDate, payload.departureTime) };
    }
    const oc = payload.origin.toUpperCase();
    const dc = payload.destination.toUpperCase();
    const matched = TRAINS.filter((t) => {
      const oi = t.stops.findIndex((s) => s.stationCode === oc);
      const di = t.stops.findIndex((s) => s.stationCode === dc);
      return oi !== -1 && di !== -1 && oi < di;
    });
    if (!matched.length) throw new Error(`No direct demo trains matched "${oc} → ${dc}".`);
    return {
      mode: 'train' as const,
      trainResults: {
        originStation: STATION_MAP.get(oc) || null,
        destinationStation: STATION_MAP.get(dc) || null,
        departureDate: payload.departureDate || new Date().toISOString().slice(0, 10),
        trains: matched.map(summarizeTrain),
        meta: { source: 'YatraIQ Browser Demo Mode', isDemo: true, lastUpdated: new Date().toISOString() },
      },
    };
  },

  getStations: (q?: string) => {
    const l = q?.toLowerCase();
    return {
      stations: l
        ? STATIONS.filter((s) => s.code.toLowerCase().includes(l) || s.name.toLowerCase().includes(l))
        : STATIONS,
    };
  },

  searchTrains: (params: { q?: string; origin?: string; destination?: string }) => {
    const q = params.q?.toLowerCase();
    const list = TRAINS.filter((t) => {
      if (q && !t.trainNumber.includes(q) && !t.trainName.toLowerCase().includes(q)) return false;
      if (params.origin && !t.stops.some((s) => s.stationCode === params.origin)) return false;
      if (params.destination && !t.stops.some((s) => s.stationCode === params.destination)) return false;
      return true;
    }).map(summarizeTrain);
    return { trains: list, meta: { lastUpdated: new Date().toISOString(), isDemo: true, source: 'Browser Demo Mode' } };
  },

  getTrainPerformance: (num: string): TrainPerformance => {
    const train = TRAINS.find((t) => t.trainNumber === num) || TRAINS[0];
    const sum = summarizeTrain(train);
    return {
      train,
      history: getTrainHistory(train),
      metrics: sum.metrics,
      activeDisruptions: sum.activeDisruptions,
      officialStatusUrl: 'https://enquiry.indianrail.gov.in/mntes/',
      bookingUrl: 'https://www.irctc.co.in/nget/train-search',
      meta: { provenance: 'demo', source: 'Browser Demo Mode (Static Host)', isDemo: true, lastUpdated: new Date().toISOString() },
    };
  },

  getDisruptions: (params?: { severity?: string; category?: string }) => ({
    disruptions: getDisruptionsList().filter((d) => {
      if (params?.severity && d.severity !== params.severity) return false;
      if (params?.category && d.category !== params.category) return false;
      return true;
    }),
    meta: { lastUpdated: new Date().toISOString(), isDemo: true },
  }),

  findEmergencyAlternatives: (payload: {
    originCode: string;
    destinationCode: string;
    originalTrainNumber?: string;
    minTransferMinutes?: number;
  }): EmergencySearchResponse => {
    const o = payload.originCode.toUpperCase();
    const d = payload.destinationCode.toUpperCase();
    const oSt = STATION_MAP.get(o) || null;
    const dSt = STATION_MAP.get(d) || null;
    const orig = TRAINS.find((t) => t.trainNumber === payload.originalTrainNumber) || null;
    const minWait = Math.max(30, payload.minTransferMinutes || 45);
    const alts: EmergencyAlternativeOption[] = [];
    const ixSet = new Set<string>();

    const durBetween = (a: { departure: string | null; arrival: string | null; day: number }, b: { departure: string | null; arrival: string | null; day: number }) =>
      Math.max(20, ((b.day - 1) * 1440 + hhmmToMin(b.arrival || b.departure || '00:00')) - ((a.day - 1) * 1440 + hhmmToMin(a.departure || a.arrival || '00:00')));

    if (oSt && dSt) {
      for (const t of TRAINS) {
        if (t.trainNumber === payload.originalTrainNumber) continue;
        const ai = t.stops.findIndex((s) => s.stationCode === o);
        const bi = t.stops.findIndex((s) => s.stationCode === d);
        if (ai !== -1 && bi !== -1 && ai < bi) {
          const s = summarizeTrain(t);
          const dur = durBetween(t.stops[ai], t.stops[bi]);
          alts.push({
            id: `direct-${t.trainNumber}`, rank: 0, type: 'direct', interchangeStation: null,
            legs: [{
              trainNumber: t.trainNumber, trainName: t.trainName, trainType: t.trainType,
              fromStation: oSt, toStation: dSt,
              departureTime: t.stops[ai].departure || '00:00', arrivalTime: t.stops[bi].arrival || '00:00',
              departureDay: t.stops[ai].day, arrivalDay: t.stops[bi].day,
              durationMin: dur, reliabilityScore: s.metrics.reliabilityScore, avgDelayMin: s.metrics.avgDelayMin,
              classes: t.classes, indicativeAvailability: 'Verify Live on IRCTC', hasDisruption: false,
              officialStatusUrl: 'https://enquiry.indianrail.gov.in/mntes/',
            }],
            transferWaitMin: 0, minFeasibleTransferMin: 0, transferBufferStatus: 'direct',
            totalDurationMin: dur, extraTimeComparedToOriginalMin: 0, feasibilityScore: Math.min(95, s.metrics.reliabilityScore + 10),
            numberOfTransfers: 0,
            eligibilityWarning: 'Rebooking requires a valid ticket for the alternate train.',
            bookingDisclaimer: 'Demo data — verify live seat availability on IRCTC.',
            bookingUrl: 'https://www.irctc.co.in/nget/train-search',
            mapCoordinates: t.stops.slice(ai, bi + 1).map((st) => STATION_MAP.get(st.stationCode)!).filter(Boolean).map((st) => ({ lat: st.lat, lng: st.lng })),
          });
        }
      }
      for (const l1 of TRAINS) {
        if (l1.trainNumber === payload.originalTrainNumber) continue;
        const ai = l1.stops.findIndex((s) => s.stationCode === o);
        if (ai === -1) continue;
        for (let ci = ai + 1; ci < l1.stops.length; ci++) {
          const cCode = l1.stops[ci].stationCode;
          const cSt = STATION_MAP.get(cCode);
          if (!cSt || cCode === d) continue;
          ixSet.add(cCode);
          for (const l2 of TRAINS) {
            if (l2.trainNumber === l1.trainNumber || l2.trainNumber === payload.originalTrainNumber) continue;
            const ci2 = l2.stops.findIndex((s) => s.stationCode === cCode);
            const bi = l2.stops.findIndex((s) => s.stationCode === d);
            if (ci2 === -1 || bi === -1 || ci2 >= bi) continue;
            let wait = hhmmToMin(l2.stops[ci2].departure || '12:00') - hhmmToMin(l1.stops[ci].arrival || '10:00');
            if (wait < 0) wait += 1440;
            if (wait < minWait || wait > 840) continue;
            const d1 = durBetween(l1.stops[ai], l1.stops[ci]);
            const d2 = durBetween(l2.stops[ci2], l2.stops[bi]);
            const s1 = summarizeTrain(l1);
            const s2 = summarizeTrain(l2);
            const score = Math.max(30, Math.min(90, Math.round((s1.metrics.reliabilityScore + s2.metrics.reliabilityScore) * 0.42)));
            alts.push({
              id: `ix-${l1.trainNumber}-${cCode}-${l2.trainNumber}`, rank: 0, type: 'interchange', interchangeStation: cSt,
              legs: [
                { trainNumber: l1.trainNumber, trainName: l1.trainName, trainType: l1.trainType, fromStation: oSt, toStation: cSt, departureTime: l1.stops[ai].departure || '00:00', arrivalTime: l1.stops[ci].arrival || '00:00', departureDay: l1.stops[ai].day, arrivalDay: l1.stops[ci].day, durationMin: d1, reliabilityScore: s1.metrics.reliabilityScore, avgDelayMin: s1.metrics.avgDelayMin, classes: l1.classes, indicativeAvailability: 'Verify Live on IRCTC', hasDisruption: false, officialStatusUrl: 'https://enquiry.indianrail.gov.in/mntes/' },
                { trainNumber: l2.trainNumber, trainName: l2.trainName, trainType: l2.trainType, fromStation: cSt, toStation: dSt, departureTime: l2.stops[ci2].departure || '00:00', arrivalTime: l2.stops[bi].arrival || '00:00', departureDay: l2.stops[ci2].day, arrivalDay: l2.stops[bi].day, durationMin: d2, reliabilityScore: s2.metrics.reliabilityScore, avgDelayMin: s2.metrics.avgDelayMin, classes: l2.classes, indicativeAvailability: 'Verify Live on IRCTC', hasDisruption: false, officialStatusUrl: 'https://enquiry.indianrail.gov.in/mntes/' },
              ],
              transferWaitMin: wait, minFeasibleTransferMin: minWait, transferBufferStatus: wait >= 75 ? 'comfortable' : 'tight',
              totalDurationMin: d1 + wait + d2, extraTimeComparedToOriginalMin: 0, feasibilityScore: score, numberOfTransfers: 1,
              eligibilityWarning: `Separate tickets are required for ${l1.trainNumber} and ${l2.trainNumber}. Never board without valid ticket eligibility.`,
              bookingDisclaimer: 'Demo interchange suggestion — verify live status on NTES.',
              bookingUrl: 'https://www.irctc.co.in/nget/train-search',
              mapCoordinates: [
                ...l1.stops.slice(ai, ci + 1),
                ...l2.stops.slice(ci2 + 1, bi + 1),
              ].map((st) => STATION_MAP.get(st.stationCode)!).filter(Boolean).map((st) => ({ lat: st.lat, lng: st.lng })),
            });
          }
        }
      }
    }

    const finalAlts = alts.sort((a, b) => b.feasibilityScore - a.feasibilityScore || a.totalDurationMin - b.totalDurationMin).slice(0, 8).map((a, i) => ({ ...a, rank: i + 1 }));
    return {
      origin: oSt, destination: dSt, originalTrain: orig, originalDurationMin: null,
      activeDisruptions: getDisruptionsList().filter((x) => payload.originalTrainNumber && x.affectedTrains.includes(payload.originalTrainNumber)),
      alternatives: finalAlts, evaluatedInterchanges: Array.from(ixSet),
      disclaimer: 'Browser demo engine — connect the Node.js API for full server-side routing.',
      officialLinks: { ntes: 'https://enquiry.indianrail.gov.in/mntes/', irctc: 'https://www.irctc.co.in/nget/train-search' },
      generatedAt: new Date().toISOString(), isDemo: true,
    };
  },

  getTrips: () => ({ trips: readTrips(), isDemo: true }),
  saveTrip: (trip: Omit<SavedTrip, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const created: SavedTrip = { ...trip, id: `trip-${Date.now()}`, userId: 'demo-user-01', createdAt: now, updatedAt: now };
    const next = [created, ...readTrips()];
    localStorage.setItem(LS_TRIPS, JSON.stringify(next));
    return { trip: created };
  },
  updateTrip: (id: string, patch: Partial<Pick<SavedTrip, 'monitoringEnabled' | 'status' | 'notes'>>) => {
    const list = readTrips().map((t) => (t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t));
    localStorage.setItem(LS_TRIPS, JSON.stringify(list));
    return { trip: list.find((t) => t.id === id)! };
  },
  deleteTrip: (id: string) => {
    localStorage.setItem(LS_TRIPS, JSON.stringify(readTrips().filter((t) => t.id !== id)));
    return { ok: true };
  },
  getAlerts: () => ({ alerts: readAlerts(), isDemo: true }),
  markAlertRead: (id: string) => {
    const list = readAlerts().map((a) => (a.id === id ? { ...a, isRead: true } : a));
    localStorage.setItem(LS_ALERTS, JSON.stringify(list));
    return { alert: list.find((a) => a.id === id)! };
  },
  markAllAlertsRead: () => {
    localStorage.setItem(LS_ALERTS, JSON.stringify(readAlerts().map((a) => ({ ...a, isRead: true }))));
    return { ok: true };
  },
  getProviders: () => ({
    providers: [
      { id: 'road', name: 'Road Traffic & Routing', provider: 'Browser Demo Corridor Dataset', configured: false, mode: 'demo', fallbackActive: true, note: 'Running as static site demo. Deploy as Render Web Service for Express API + live env keys.' },
      { id: 'railway', name: 'Indian Railways & NTES', provider: 'Browser Demo Railway Dataset', configured: false, mode: 'demo', fallbackActive: true, note: 'Always verify live status on official NTES / IRCTC.' },
      { id: 'weather', name: 'Weather Conditions', provider: 'Demo Observations', configured: false, mode: 'demo', fallbackActive: true, note: 'Configure OPENWEATHER_API_KEY on backend for live weather.' },
      { id: 'database', name: 'Persistence Layer', provider: 'Browser localStorage (Static Demo)', configured: false, mode: 'demo', fallbackActive: true, note: 'PostgreSQL + PostGIS schema available at database/schema.sql.' },
    ] as ProviderStatus[],
    analyticsPipeline: { pythonModule: 'analytics/traffic_predictor.py', databaseSchema: 'database/schema.sql' },
    serverTime: new Date().toISOString(),
  }),
  getMe: (): { user: UserProfile; isDemoAccount: boolean } => ({
    user: { id: 'demo-user-01', email: 'traveller@yatraiq.demo', fullName: 'Aarav Sen (Demo)', preferredMode: 'both', alertsEnabled: true, createdAt: new Date().toISOString() },
    isDemoAccount: true,
  }),
};
