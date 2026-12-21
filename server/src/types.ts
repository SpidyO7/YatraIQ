export type DataProvenance = 'demo' | 'live' | 'cached' | 'predicted';
export type CongestionLevel = 'low' | 'moderate' | 'high' | 'severe';
export type DisruptionSeverity = 'low' | 'moderate' | 'high' | 'critical';
export type DisruptionCategory =
  | 'track_maintenance'
  | 'engineering_block'
  | 'single_line_working'
  | 'route_diversion'
  | 'cancelled_train'
  | 'short_terminated'
  | 'short_originating'
  | 'station_operational';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface DataMeta {
  provenance: DataProvenance;
  source: string;
  isDemo: boolean;
  lastUpdated: string;
  disclaimer?: string;
}

export interface RoadRoute {
  id: string;
  corridorKey: string;
  name: string;
  variant: 'fastest' | 'least_congested' | 'alternative';
  origin: string;
  destination: string;
  highway: string;
  region: string;
  distanceKm: number;
  baseDurationMin: number;
  currentDurationMin: number;
  currentCongestion: CongestionLevel;
  coordinates: LatLng[];
  warnings: string[];
  tollEstimateInr: number;
  surfaceNote: string;
}

export interface TrafficObservation {
  routeId: string;
  observedDate: string; // YYYY-MM-DD
  dayOfWeek: number; // 0=Sun..6=Sat
  dayName: string;
  isWeekend: boolean;
  timeSlot: string; // HH:MM
  avgSpeedKmh: number;
  durationMin: number;
  congestionLevel: CongestionLevel;
  delayMin: number;
  weather: string;
  provenance: DataProvenance;
}

export interface DepartureWindowOption {
  timeSlot: string;
  label: string;
  predictedDurationMin: number;
  predictedDelayMin: number;
  congestionLevel: CongestionLevel;
  confidencePct: number;
  isSelected: boolean;
  isRecommended: boolean;
  deltaFromSelectedMin: number;
}

export interface TrafficAnalysis {
  route: RoadRoute;
  alternativeRoutes: RoadRoute[];
  targetDate: string;
  targetDayName: string;
  isWeekendTarget: boolean;
  targetTime: string;
  currentConditions: {
    durationMin: number;
    delayMin: number;
    avgSpeedKmh: number;
    congestionLevel: CongestionLevel;
    weather: string;
    provenance: DataProvenance;
  };
  prediction: {
    durationMin: number;
    delayMin: number;
    avgSpeedKmh: number;
    congestionLevel: CongestionLevel;
    confidencePct: number;
    sampleCount: number;
    comparedGroup: string; // e.g., "Matched weekdays (Mon–Fri) around 18:30"
    modelLabel: string;
    provenance: DataProvenance;
  };
  summary: {
    sevenDayAvgDurationMin: number;
    sevenDayAvgDelayMin: number;
    peakCongestionPeriod: string;
    reliabilityScore: number;
    reliabilityTier: 'Reliable' | 'Moderate' | 'Volatile';
  };
  sevenDayTrend: Array<{
    date: string;
    label: string;
    dayName: string;
    isWeekend: boolean;
    durationMin: number;
    delayMin: number;
    avgSpeedKmh: number;
    congestionLevel: CongestionLevel;
    weather: string;
  }>;
  weekdayVsWeekend: Array<{
    timeSlot: string;
    weekdayAvgMin: number;
    weekendAvgMin: number;
    weekdayDelayMin: number;
    weekendDelayMin: number;
  }>;
  departureWindows: DepartureWindowOption[];
  weatherForecast: {
    condition: string;
    temperatureC: number;
    precipitationChancePct: number;
    visibilityNote: string;
    provenance: DataProvenance;
  };
  meta: DataMeta;
}

export interface Station {
  code: string;
  name: string;
  city: string;
  state: string;
  zone: string;
  lat: number;
  lng: number;
  isJunction: boolean;
  platforms: number;
}

export interface TrainStop {
  stationCode: string;
  stationName: string;
  arrival: string | null;
  departure: string | null;
  haltMin: number;
  day: number;
  distanceKm: number;
}

export interface TrainRunningRecord {
  date: string;
  dayName: string;
  scheduledDeparture: string;
  actualDeparture: string;
  scheduledArrival: string;
  actualArrival: string;
  delayMin: number;
  cancelled: boolean;
  diverted: boolean;
  statusNote: string;
  provenance: DataProvenance;
}

export interface Train {
  trainNumber: string;
  trainName: string;
  trainType: 'Rajdhani' | 'Vande Bharat' | 'Shatabdi' | 'Superfast' | 'Mail/Express';
  originCode: string;
  destinationCode: string;
  runningDays: number[]; // 0=Sun..6=Sat
  classes: string[];
  totalDistanceKm: number;
  avgSpeedKmh: number;
  stops: TrainStop[];
  baseStatusNote?: string;
}

export interface TrainPerformance {
  train: Train;
  history: TrainRunningRecord[];
  metrics: {
    totalRuns: number;
    avgDelayMin: number;
    maxDelayMin: number;
    otpPct: number;
    cancellations: number;
    diversions: number;
    reliabilityScore: number;
    reliabilityTier: 'Reliable' | 'Moderate' | 'Volatile';
    trendDirection: 'improving' | 'stable' | 'worsening';
  };
  activeDisruptions: RailwayDisruption[];
  officialStatusUrl: string;
  bookingUrl: string;
  meta: DataMeta;
}

export interface RailwayDisruption {
  id: string;
  category: DisruptionCategory;
  severity: DisruptionSeverity;
  title: string;
  affectedSection: string;
  affectedStations: string[];
  affectedTrains: string[];
  validFrom: string;
  validUntil: string;
  passengerImpact: string;
  recommendation: string;
  sourceName: string;
  sourceUrl: string;
  lastUpdated: string;
  isDemo: boolean;
}

export interface EmergencyAlternativeOption {
  id: string;
  rank: number;
  type: 'direct' | 'interchange';
  interchangeStation: Station | null;
  legs: Array<{
    trainNumber: string;
    trainName: string;
    trainType: string;
    fromStation: Station;
    toStation: Station;
    departureTime: string;
    arrivalTime: string;
    departureDay: number;
    arrivalDay: number;
    durationMin: number;
    reliabilityScore: number;
    avgDelayMin: number;
    classes: string[];
    indicativeAvailability: 'Likely Available (Demo)' | 'Waitlist Risk (Demo)' | 'Verify Live on IRCTC';
    hasDisruption: boolean;
    officialStatusUrl: string;
  }>;
  transferWaitMin: number;
  minFeasibleTransferMin: number;
  transferBufferStatus: 'comfortable' | 'tight' | 'direct';
  totalDurationMin: number;
  extraTimeComparedToOriginalMin: number;
  feasibilityScore: number;
  numberOfTransfers: number;
  eligibilityWarning: string;
  bookingDisclaimer: string;
  bookingUrl: string;
  mapCoordinates: LatLng[];
}

export interface SavedTrip {
  id: string;
  userId: string;
  tripType: 'road' | 'train' | 'saved_train';
  title: string;
  origin: string;
  destination: string;
  referenceId: string; // routeId or trainNumber
  departureDate?: string;
  departureTime?: string;
  status: 'upcoming' | 'monitoring' | 'completed' | 'disrupted';
  monitoringEnabled: boolean;
  notes?: string;
  estimatedDurationMin?: number;
  reliabilityScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TravelAlert {
  id: string;
  tripId?: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  sourceLabel: string;
  isRead: boolean;
  actionTarget?: { page: string; refId?: string };
  createdAt: string;
  isDemo: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  preferredMode: 'road' | 'train' | 'both';
  alertsEnabled: boolean;
  createdAt: string;
}
