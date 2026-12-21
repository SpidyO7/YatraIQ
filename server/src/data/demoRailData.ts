import type { RailwayDisruption, Station, Train, TrainRunningRecord } from '../types.js';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const STATIONS: Station[] = [
  { code: 'GHY', name: 'Guwahati', city: 'Guwahati', state: 'Assam', zone: 'NFR', lat: 26.1819, lng: 91.7509, isJunction: true, platforms: 7 },
  { code: 'NBQ', name: 'New Bongaigaon Jn', city: 'Bongaigaon', state: 'Assam', zone: 'NFR', lat: 26.4730, lng: 90.5450, isJunction: true, platforms: 5 },
  { code: 'NJP', name: 'New Jalpaiguri', city: 'Siliguri', state: 'West Bengal', zone: 'NFR', lat: 26.6820, lng: 88.4410, isJunction: true, platforms: 8 },
  { code: 'MLDT', name: 'Malda Town', city: 'Malda', state: 'West Bengal', zone: 'ER', lat: 25.0020, lng: 88.1410, isJunction: true, platforms: 7 },
  { code: 'HWH', name: 'Howrah Jn', city: 'Kolkata', state: 'West Bengal', zone: 'ER', lat: 22.5839, lng: 88.3426, isJunction: true, platforms: 23 },
  { code: 'SDAH', name: 'Sealdah', city: 'Kolkata', state: 'West Bengal', zone: 'ER', lat: 22.5675, lng: 88.3712, isJunction: true, platforms: 21 },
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

export const STATION_MAP = new Map<string, Station>(STATIONS.map((s) => [s.code, s]));

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export const TRAINS: Train[] = [
  // East / Northeast Corridor (GHY <-> NJP <-> MLDT <-> HWH/SDAH)
  {
    trainNumber: '12346',
    trainName: 'Saraighat Express',
    trainType: 'Superfast',
    originCode: 'GHY',
    destinationCode: 'HWH',
    runningDays: ALL_DAYS,
    classes: ['SL', '3A', '2A', '1A'],
    totalDistanceKm: 988,
    avgSpeedKmh: 58.2,
    stops: [
      { stationCode: 'GHY', stationName: 'Guwahati', arrival: null, departure: '12:20', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'NBQ', stationName: 'New Bongaigaon Jn', arrival: '15:05', departure: '15:15', haltMin: 10, day: 1, distanceKm: 158 },
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: '19:15', departure: '19:25', haltMin: 10, day: 1, distanceKm: 407 },
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: '23:10', departure: '23:20', haltMin: 10, day: 1, distanceKm: 641 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '05:15', departure: null, haltMin: 0, day: 2, distanceKm: 988 },
    ],
  },
  {
    trainNumber: '12508',
    trainName: 'Aronai Superfast',
    trainType: 'Superfast',
    originCode: 'GHY',
    destinationCode: 'HWH',
    runningDays: ALL_DAYS,
    classes: ['SL', '3A', '2A'],
    totalDistanceKm: 988,
    avgSpeedKmh: 54.0,
    stops: [
      { stationCode: 'GHY', stationName: 'Guwahati', arrival: null, departure: '06:15', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'NBQ', stationName: 'New Bongaigaon Jn', arrival: '09:15', departure: '09:25', haltMin: 10, day: 1, distanceKm: 158 },
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: '13:30', departure: '13:45', haltMin: 15, day: 1, distanceKm: 407 },
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: '17:50', departure: '18:00', haltMin: 10, day: 1, distanceKm: 641 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '00:25', departure: null, haltMin: 0, day: 2, distanceKm: 988 },
    ],
  },
  {
    trainNumber: '22302',
    trainName: 'NJP–Howrah Vande Bharat',
    trainType: 'Vande Bharat',
    originCode: 'NJP',
    destinationCode: 'HWH',
    runningDays: [0, 1, 2, 4, 5, 6],
    classes: ['CC', 'EC'],
    totalDistanceKm: 561,
    avgSpeedKmh: 76.5,
    stops: [
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: null, departure: '15:05', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: '18:00', departure: '18:03', haltMin: 3, day: 1, distanceKm: 234 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '22:35', departure: null, haltMin: 0, day: 1, distanceKm: 561 },
    ],
  },
  {
    trainNumber: '12042',
    trainName: 'NJP–Howrah Shatabdi',
    trainType: 'Shatabdi',
    originCode: 'NJP',
    destinationCode: 'HWH',
    runningDays: [1, 2, 3, 4, 5, 6],
    classes: ['CC', 'EC'],
    totalDistanceKm: 561,
    avgSpeedKmh: 70.1,
    stops: [
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: null, departure: '05:30', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: '08:45', departure: '08:50', haltMin: 5, day: 1, distanceKm: 234 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '13:35', departure: null, haltMin: 0, day: 1, distanceKm: 561 },
    ],
  },
  {
    trainNumber: '15960',
    trainName: 'Kamrup Express',
    trainType: 'Mail/Express',
    originCode: 'GHY',
    destinationCode: 'HWH',
    runningDays: ALL_DAYS,
    classes: ['SL', '3A', '2A', '1A'],
    totalDistanceKm: 1002,
    avgSpeedKmh: 50.4,
    stops: [
      { stationCode: 'GHY', stationName: 'Guwahati', arrival: null, departure: '08:30', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'NBQ', stationName: 'New Bongaigaon Jn', arrival: '11:45', departure: '11:55', haltMin: 10, day: 1, distanceKm: 158 },
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: '16:20', departure: '16:35', haltMin: 15, day: 1, distanceKm: 407 },
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: '20:45', departure: '20:55', haltMin: 10, day: 1, distanceKm: 641 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '04:20', departure: null, haltMin: 0, day: 2, distanceKm: 1002 },
    ],
  },
  {
    trainNumber: '20504',
    trainName: 'GHY–NDLS Rajdhani Express',
    trainType: 'Rajdhani',
    originCode: 'GHY',
    destinationCode: 'NDLS',
    runningDays: [1, 3, 5, 6],
    classes: ['3A', '2A', '1A'],
    totalDistanceKm: 1924,
    avgSpeedKmh: 71.2,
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
    trainNumber: '13148',
    trainName: 'Uttarbanga Express',
    trainType: 'Mail/Express',
    originCode: 'NJP',
    destinationCode: 'HWH',
    runningDays: ALL_DAYS,
    classes: ['SL', '3A', '2A'],
    totalDistanceKm: 561,
    avgSpeedKmh: 52.0,
    stops: [
      { stationCode: 'NJP', stationName: 'New Jalpaiguri', arrival: null, departure: '20:45', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: '00:35', departure: '00:45', haltMin: 10, day: 2, distanceKm: 234 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '07:20', departure: null, haltMin: 0, day: 2, distanceKm: 561 },
    ],
  },
  {
    trainNumber: '13012',
    trainName: 'Malda–Howrah Intercity',
    trainType: 'Superfast',
    originCode: 'MLDT',
    destinationCode: 'HWH',
    runningDays: ALL_DAYS,
    classes: ['2S', 'CC', '3A'],
    totalDistanceKm: 347,
    avgSpeedKmh: 62.5,
    stops: [
      { stationCode: 'MLDT', stationName: 'Malda Town', arrival: null, departure: '04:30', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '10:05', departure: null, haltMin: 0, day: 1, distanceKm: 347 },
    ],
  },

  // Delhi <-> Howrah Trunk (NDLS <-> CNB <-> PRYJ <-> DDU <-> PNBE <-> ASN <-> HWH)
  {
    trainNumber: '12302',
    trainName: 'Howrah Rajdhani Express',
    trainType: 'Rajdhani',
    originCode: 'NDLS',
    destinationCode: 'HWH',
    runningDays: ALL_DAYS,
    classes: ['3A', '2A', '1A'],
    totalDistanceKm: 1451,
    avgSpeedKmh: 84.8,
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
    trainNumber: '12310',
    trainName: 'Tejas Rajdhani (Patna)',
    trainType: 'Rajdhani',
    originCode: 'NDLS',
    destinationCode: 'PNBE',
    runningDays: ALL_DAYS,
    classes: ['3A', '2A', '1A'],
    totalDistanceKm: 1001,
    avgSpeedKmh: 82.0,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrival: null, departure: '17:10', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrival: '21:55', departure: '22:00', haltMin: 5, day: 1, distanceKm: 441 },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', arrival: '00:10', departure: '00:12', haltMin: 2, day: 2, distanceKm: 635 },
      { stationCode: 'DDU', stationName: 'Pt. DD Upadhyaya Jn', arrival: '02:15', departure: '02:25', haltMin: 10, day: 2, distanceKm: 787 },
      { stationCode: 'PNBE', stationName: 'Patna Jn', arrival: '05:15', departure: null, haltMin: 0, day: 2, distanceKm: 1001 },
    ],
  },
  {
    trainNumber: '12304',
    trainName: 'Poorva Express',
    trainType: 'Superfast',
    originCode: 'NDLS',
    destinationCode: 'HWH',
    runningDays: [0, 3, 4, 6],
    classes: ['SL', '3A', '2A', '1A'],
    totalDistanceKm: 1529,
    avgSpeedKmh: 66.5,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrival: null, departure: '17:40', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrival: '22:45', departure: '22:50', haltMin: 5, day: 1, distanceKm: 441 },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', arrival: '01:10', departure: '01:15', haltMin: 5, day: 2, distanceKm: 635 },
      { stationCode: 'DDU', stationName: 'Pt. DD Upadhyaya Jn', arrival: '03:50', departure: '04:00', haltMin: 10, day: 2, distanceKm: 787 },
      { stationCode: 'PNBE', stationName: 'Patna Jn', arrival: '06:55', departure: '07:05', haltMin: 10, day: 2, distanceKm: 1001 },
      { stationCode: 'ASN', stationName: 'Asansol Jn', arrival: '13:05', departure: '13:10', haltMin: 5, day: 2, distanceKm: 1329 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '16:55', departure: null, haltMin: 0, day: 2, distanceKm: 1529 },
    ],
  },
  {
    trainNumber: '22348',
    trainName: 'Patna–Howrah Vande Bharat',
    trainType: 'Vande Bharat',
    originCode: 'PNBE',
    destinationCode: 'HWH',
    runningDays: [0, 1, 2, 4, 5, 6],
    classes: ['CC', 'EC'],
    totalDistanceKm: 535,
    avgSpeedKmh: 78.9,
    stops: [
      { stationCode: 'PNBE', stationName: 'Patna Jn', arrival: null, departure: '08:00', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'ASN', stationName: 'Asansol Jn', arrival: '12:15', departure: '12:17', haltMin: 2, day: 1, distanceKm: 335 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '14:35', departure: null, haltMin: 0, day: 1, distanceKm: 535 },
    ],
  },
  {
    trainNumber: '12322',
    trainName: 'Mumbai–Howrah Mail',
    trainType: 'Mail/Express',
    originCode: 'DDU',
    destinationCode: 'HWH',
    runningDays: ALL_DAYS,
    classes: ['SL', '3A', '2A', '1A'],
    totalDistanceKm: 664,
    avgSpeedKmh: 58.6,
    stops: [
      { stationCode: 'DDU', stationName: 'Pt. DD Upadhyaya Jn', arrival: null, departure: '03:15', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'ASN', stationName: 'Asansol Jn', arrival: '10:55', departure: '11:00', haltMin: 5, day: 1, distanceKm: 464 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '14:35', departure: null, haltMin: 0, day: 1, distanceKm: 664 },
    ],
  },
  {
    trainNumber: '12314',
    trainName: 'Sealdah Rajdhani Express',
    trainType: 'Rajdhani',
    originCode: 'CNB',
    destinationCode: 'HWH',
    runningDays: ALL_DAYS,
    classes: ['3A', '2A', '1A'],
    totalDistanceKm: 1010,
    avgSpeedKmh: 81.2,
    stops: [
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrival: null, departure: '23:10', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', arrival: '01:20', departure: '01:22', haltMin: 2, day: 2, distanceKm: 194 },
      { stationCode: 'DDU', stationName: 'Pt. DD Upadhyaya Jn', arrival: '03:35', departure: '03:45', haltMin: 10, day: 2, distanceKm: 346 },
      { stationCode: 'ASN', stationName: 'Asansol Jn', arrival: '08:50', departure: '08:52', haltMin: 2, day: 2, distanceKm: 810 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '11:35', departure: null, haltMin: 0, day: 2, distanceKm: 1010 },
    ],
  },
  {
    trainNumber: '22436',
    trainName: 'NDLS–Varanasi Vande Bharat',
    trainType: 'Vande Bharat',
    originCode: 'NDLS',
    destinationCode: 'PRYJ',
    runningDays: [0, 2, 3, 4, 5, 6],
    classes: ['CC', 'EC'],
    totalDistanceKm: 635,
    avgSpeedKmh: 94.0,
    stops: [
      { stationCode: 'NDLS', stationName: 'New Delhi', arrival: null, departure: '06:00', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'CNB', stationName: 'Kanpur Central', arrival: '10:08', departure: '10:10', haltMin: 2, day: 1, distanceKm: 441 },
      { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', arrival: '12:08', departure: null, haltMin: 0, day: 1, distanceKm: 635 },
    ],
  },
  {
    trainNumber: '12382',
    trainName: 'PRYJ–Howrah Express',
    trainType: 'Superfast',
    originCode: 'PRYJ',
    destinationCode: 'HWH',
    runningDays: ALL_DAYS,
    classes: ['SL', '3A', '2A'],
    totalDistanceKm: 816,
    avgSpeedKmh: 62.0,
    stops: [
      { stationCode: 'PRYJ', stationName: 'Prayagraj Jn', arrival: null, departure: '14:15', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'DDU', stationName: 'Pt. DD Upadhyaya Jn', arrival: '17:05', departure: '17:15', haltMin: 10, day: 1, distanceKm: 152 },
      { stationCode: 'ASN', stationName: 'Asansol Jn', arrival: '00:25', departure: '00:30', haltMin: 5, day: 2, distanceKm: 616 },
      { stationCode: 'HWH', stationName: 'Howrah Jn', arrival: '03:25', departure: null, haltMin: 0, day: 2, distanceKm: 816 },
    ],
  },

  // South Corridor (MYS <-> SBC <-> JTJ <-> KPD <-> MAS)
  {
    trainNumber: '12008',
    trainName: 'MYS–MAS Shatabdi Express',
    trainType: 'Shatabdi',
    originCode: 'MYS',
    destinationCode: 'MAS',
    runningDays: [0, 1, 2, 4, 5, 6],
    classes: ['CC', 'EC'],
    totalDistanceKm: 500,
    avgSpeedKmh: 71.4,
    stops: [
      { stationCode: 'MYS', stationName: 'Mysuru Jn', arrival: null, departure: '14:15', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'SBC', stationName: 'KSR Bengaluru', arrival: '16:15', departure: '16:20', haltMin: 5, day: 1, distanceKm: 139 },
      { stationCode: 'KPD', stationName: 'Katpadi Jn', arrival: '19:23', departure: '19:25', haltMin: 2, day: 1, distanceKm: 370 },
      { stationCode: 'MAS', stationName: 'MGR Chennai Central', arrival: '21:25', departure: null, haltMin: 0, day: 1, distanceKm: 500 },
    ],
  },
  {
    trainNumber: '20607',
    trainName: 'MAS–MYS Vande Bharat',
    trainType: 'Vande Bharat',
    originCode: 'SBC',
    destinationCode: 'MAS',
    runningDays: [0, 1, 2, 4, 5, 6],
    classes: ['CC', 'EC'],
    totalDistanceKm: 361,
    avgSpeedKmh: 82.0,
    stops: [
      { stationCode: 'SBC', stationName: 'KSR Bengaluru', arrival: null, departure: '17:50', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'KPD', stationName: 'Katpadi Jn', arrival: '20:28', departure: '20:30', haltMin: 2, day: 1, distanceKm: 231 },
      { stationCode: 'MAS', stationName: 'MGR Chennai Central', arrival: '22:15', departure: null, haltMin: 0, day: 1, distanceKm: 361 },
    ],
  },
  {
    trainNumber: '12608',
    trainName: 'Lalbagh Superfast',
    trainType: 'Superfast',
    originCode: 'SBC',
    destinationCode: 'MAS',
    runningDays: ALL_DAYS,
    classes: ['2S', 'CC'],
    totalDistanceKm: 361,
    avgSpeedKmh: 62.0,
    stops: [
      { stationCode: 'SBC', stationName: 'KSR Bengaluru', arrival: null, departure: '06:25', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'JTJ', stationName: 'Jolarpettai Jn', arrival: '08:50', departure: '08:52', haltMin: 2, day: 1, distanceKm: 147 },
      { stationCode: 'KPD', stationName: 'Katpadi Jn', arrival: '10:05', departure: '10:07', haltMin: 2, day: 1, distanceKm: 231 },
      { stationCode: 'MAS', stationName: 'MGR Chennai Central', arrival: '12:15', departure: null, haltMin: 0, day: 1, distanceKm: 361 },
    ],
  },
  {
    trainNumber: '12658',
    trainName: 'SBC–MAS Mail',
    trainType: 'Mail/Express',
    originCode: 'SBC',
    destinationCode: 'MAS',
    runningDays: ALL_DAYS,
    classes: ['SL', '3A', '2A', '1A'],
    totalDistanceKm: 361,
    avgSpeedKmh: 60.5,
    stops: [
      { stationCode: 'SBC', stationName: 'KSR Bengaluru', arrival: null, departure: '22:40', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'JTJ', stationName: 'Jolarpettai Jn', arrival: '01:05', departure: '01:08', haltMin: 3, day: 2, distanceKm: 147 },
      { stationCode: 'KPD', stationName: 'Katpadi Jn', arrival: '02:23', departure: '02:25', haltMin: 2, day: 2, distanceKm: 231 },
      { stationCode: 'MAS', stationName: 'MGR Chennai Central', arrival: '04:30', departure: null, haltMin: 0, day: 2, distanceKm: 361 },
    ],
  },
  {
    trainNumber: '12639',
    trainName: 'Brindavan Express',
    trainType: 'Superfast',
    originCode: 'JTJ',
    destinationCode: 'MAS',
    runningDays: ALL_DAYS,
    classes: ['2S', 'CC'],
    totalDistanceKm: 214,
    avgSpeedKmh: 65.0,
    stops: [
      { stationCode: 'JTJ', stationName: 'Jolarpettai Jn', arrival: null, departure: '10:35', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'KPD', stationName: 'Katpadi Jn', arrival: '11:45', departure: '11:47', haltMin: 2, day: 1, distanceKm: 84 },
      { stationCode: 'MAS', stationName: 'MGR Chennai Central', arrival: '13:55', departure: null, haltMin: 0, day: 1, distanceKm: 214 },
    ],
  },

  // West Corridor (MMCT <-> KYN <-> PUNE)
  {
    trainNumber: '12127',
    trainName: 'Intercity Express',
    trainType: 'Superfast',
    originCode: 'MMCT',
    destinationCode: 'PUNE',
    runningDays: ALL_DAYS,
    classes: ['2S', 'CC'],
    totalDistanceKm: 192,
    avgSpeedKmh: 59.0,
    stops: [
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrival: null, departure: '06:40', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'KYN', stationName: 'Kalyan Jn', arrival: '07:35', departure: '07:38', haltMin: 3, day: 1, distanceKm: 54 },
      { stationCode: 'PUNE', stationName: 'Pune Jn', arrival: '09:57', departure: null, haltMin: 0, day: 1, distanceKm: 192 },
    ],
  },
  {
    trainNumber: '12123',
    trainName: 'Deccan Queen',
    trainType: 'Superfast',
    originCode: 'MMCT',
    destinationCode: 'PUNE',
    runningDays: ALL_DAYS,
    classes: ['2S', 'CC', 'EC'],
    totalDistanceKm: 192,
    avgSpeedKmh: 58.5,
    stops: [
      { stationCode: 'MMCT', stationName: 'Mumbai Central', arrival: null, departure: '17:10', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'KYN', stationName: 'Kalyan Jn', arrival: '18:05', departure: '18:08', haltMin: 3, day: 1, distanceKm: 54 },
      { stationCode: 'PUNE', stationName: 'Pune Jn', arrival: '20:25', departure: null, haltMin: 0, day: 1, distanceKm: 192 },
    ],
  },
  {
    trainNumber: '11007',
    trainName: 'Deccan Express',
    trainType: 'Mail/Express',
    originCode: 'KYN',
    destinationCode: 'PUNE',
    runningDays: ALL_DAYS,
    classes: ['2S', 'CC'],
    totalDistanceKm: 138,
    avgSpeedKmh: 52.0,
    stops: [
      { stationCode: 'KYN', stationName: 'Kalyan Jn', arrival: null, departure: '09:10', haltMin: 0, day: 1, distanceKm: 0 },
      { stationCode: 'PUNE', stationName: 'Pune Jn', arrival: '11:50', departure: null, haltMin: 0, day: 1, distanceKm: 138 },
    ],
  },
];

// Deterministic running-history generator per train (7-day rolling window)
const TRAIN_DELAY_PROFILES: Record<string, { baseDelay: number; spread: number; cancelDay?: number; divertDay?: number }> = {
  '12346': { baseDelay: 42, spread: 34, divertDay: 2 },
  '12508': { baseDelay: 28, spread: 22 },
  '22302': { baseDelay: 8, spread: 10 },
  '12042': { baseDelay: 12, spread: 12 },
  '15960': { baseDelay: 55, spread: 38, cancelDay: 4 },
  '20504': { baseDelay: 18, spread: 18 },
  '13148': { baseDelay: 35, spread: 24 },
  '13012': { baseDelay: 11, spread: 10 },
  '12302': { baseDelay: 26, spread: 29 },
  '12310': { baseDelay: 14, spread: 14 },
  '12304': { baseDelay: 38, spread: 30, divertDay: 3 },
  '22348': { baseDelay: 7, spread: 9 },
  '12322': { baseDelay: 48, spread: 32 },
  '12314': { baseDelay: 19, spread: 16 },
  '22436': { baseDelay: 6, spread: 8 },
  '12382': { baseDelay: 31, spread: 24 },
  '12008': { baseDelay: 10, spread: 11 },
  '20607': { baseDelay: 5, spread: 7 },
  '12608': { baseDelay: 17, spread: 14 },
  '12658': { baseDelay: 22, spread: 18 },
  '12639': { baseDelay: 14, spread: 12 },
  '12127': { baseDelay: 11, spread: 10 },
  '12123': { baseDelay: 9, spread: 9 },
  '11007': { baseDelay: 16, spread: 14 },
};

function hashUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

function addMinutesToHHMM(hhmm: string, mins: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = ((h * 60 + m + mins) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function getDemoTrainHistory(train: Train): TrainRunningRecord[] {
  const profile = TRAIN_DELAY_PROFILES[train.trainNumber] || { baseDelay: 18, spread: 15 };
  const schedDep = train.stops[0].departure || '06:00';
  const schedArr = train.stops[train.stops.length - 1].arrival || '18:00';
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const records: TrainRunningRecord[] = [];
  for (let i = 7; i >= 1; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const cancelled = profile.cancelDay === i;
    const diverted = !cancelled && profile.divertDay === i;
    const raw = hashUnit(`${train.trainNumber}-${dateStr}`);
    const delayMin = cancelled ? 0 : Math.max(0, Math.round(profile.baseDelay + (raw - 0.42) * profile.spread * 2));
    const depDelay = cancelled ? 0 : Math.max(0, Math.round(delayMin * 0.35));

    records.push({
      date: dateStr,
      dayName: DAY_NAMES[d.getDay()],
      scheduledDeparture: schedDep,
      actualDeparture: cancelled ? 'CANCELLED' : addMinutesToHHMM(schedDep, depDelay),
      scheduledArrival: schedArr,
      actualArrival: cancelled ? 'CANCELLED' : addMinutesToHHMM(schedArr, delayMin),
      delayMin,
      cancelled,
      diverted,
      statusNote: cancelled
        ? 'Sample demo record: service cancelled due to scheduled block.'
        : diverted
          ? 'Sample demo record: diverted via alternate loop section.'
          : delayMin <= 15
            ? 'On time (within 15 min threshold).'
            : `Delayed by ${delayMin} min at destination.`,
      provenance: 'demo',
    });
  }
  return records;
}

export function getDemoDisruptions(): RailwayDisruption[] {
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();
  const hoursAhead = (h: number) => new Date(now.getTime() + h * 3600_000).toISOString();

  return [
    {
      id: 'dis-nfr-nbq-01',
      category: 'engineering_block',
      severity: 'high',
      title: 'Scheduled Engineering Block · NBQ–NJP Section',
      affectedSection: 'New Bongaigaon (NBQ) – New Jalpaiguri (NJP)',
      affectedStations: ['NBQ', 'NJP'],
      affectedTrains: ['12346', '15960'],
      validFrom: hoursAgo(4),
      validUntil: hoursAhead(36),
      passengerImpact:
        'Expected delays of 45–95 min on down mail/express services. Connecting passengers toward Howrah should consider switching at NJP.',
      recommendation:
        'Check official NTES live running status before boarding. Use Emergency Alternative Finder to evaluate NJP interchange services.',
      sourceName: 'Demo Sample Notice (Not Live NTES)',
      sourceUrl: 'https://enquiry.indianrail.gov.in/',
      lastUpdated: hoursAgo(1),
      isDemo: true,
    },
    {
      id: 'dis-ncr-cnb-02',
      category: 'single_line_working',
      severity: 'critical',
      title: 'Single-Line Working & Reschedule · CNB–PRYJ',
      affectedSection: 'Kanpur Central (CNB) – Prayagraj Jn (PRYJ)',
      affectedStations: ['CNB', 'PRYJ'],
      affectedTrains: ['12302', '12304'],
      validFrom: hoursAgo(2),
      validUntil: hoursAhead(18),
      passengerImpact:
        'Throughput reduced across eastbound trunk line. High-priority Rajdhani and Superfast services may incur 60–110 min hold delays.',
      recommendation:
        'Evaluate interchange options via Kanpur Central (CNB), Prayagraj (PRYJ), or Patna (PNBE) before departure.',
      sourceName: 'Demo Sample Notice (Not Live NTES)',
      sourceUrl: 'https://enquiry.indianrail.gov.in/',
      lastUpdated: hoursAgo(0.5),
      isDemo: true,
    },
    {
      id: 'dis-er-mldt-03',
      category: 'track_maintenance',
      severity: 'moderate',
      title: 'Overnight Track Maintenance · Malda Town Approach',
      affectedSection: 'Malda Town (MLDT) – Rampurhat Outer',
      affectedStations: ['MLDT'],
      affectedTrains: ['13148', '13012'],
      validFrom: hoursAhead(6),
      validUntil: hoursAhead(20),
      passengerImpact:
        'Speed restriction (45 km/h) in effect during overnight corridor block. Minor delays of 20–35 min expected.',
      recommendation:
        'Allow extra buffer time for onward connections from Howrah Jn.',
      sourceName: 'Demo Sample Notice (Not Live NTES)',
      sourceUrl: 'https://enquiry.indianrail.gov.in/',
      lastUpdated: hoursAgo(3),
      isDemo: true,
    },
    {
      id: 'dis-cr-kyn-04',
      category: 'route_diversion',
      severity: 'moderate',
      title: 'Signalling Upgrade · Kalyan Jn Outer Yard',
      affectedSection: 'Kalyan Jn (KYN) – Karjat Ghat Entry',
      affectedStations: ['KYN'],
      affectedTrains: ['11007'],
      validFrom: hoursAgo(6),
      validUntil: hoursAhead(12),
      passengerImpact:
        'Platform re-allocations and 15–30 min congestion delays expected on Deccan-bound services.',
      recommendation:
        'Re-verify platform numbers at Kalyan Jn via official station enquiry.',
      sourceName: 'Demo Sample Notice (Not Live NTES)',
      sourceUrl: 'https://enquiry.indianrail.gov.in/',
      lastUpdated: hoursAgo(2),
      isDemo: true,
    },
    {
      id: 'dis-sr-jtj-05',
      category: 'station_operational',
      severity: 'low',
      title: 'Platform Maintenance · Jolarpettai Jn Platform 3',
      affectedSection: 'Jolarpettai Jn (JTJ)',
      affectedStations: ['JTJ'],
      affectedTrains: ['12639', '12658'],
      validFrom: hoursAgo(12),
      validUntil: hoursAhead(24),
      passengerImpact:
        'Temporary platform reallocation only. Minimal delay impact (5–12 min).',
      recommendation:
        'No rerouting necessary; allow 5 extra minutes for foot-overbridge transfer.',
      sourceName: 'Demo Sample Notice (Not Live NTES)',
      sourceUrl: 'https://enquiry.indianrail.gov.in/',
      lastUpdated: hoursAgo(4),
      isDemo: true,
    },
  ];
}
