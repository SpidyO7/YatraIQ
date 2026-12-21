import { getRailProvider } from '../adapters/railProvider.js';
import { STATION_MAP, TRAINS } from '../data/demoRailData.js';
import type { EmergencyAlternativeOption, RailwayDisruption, Train, TrainStop } from '../types.js';
import { computeTrainMetrics } from './railEngine.js';

function stopMinutes(timeHHMM: string | null, day: number): number {
  if (!timeHHMM) return 0;
  const [h, m] = timeHHMM.split(':').map(Number);
  return (day - 1) * 1440 + h * 60 + m;
}

function legDurationMin(from: TrainStop, to: TrainStop): number {
  const start = stopMinutes(from.departure || from.arrival, from.day);
  const end = stopMinutes(to.arrival || to.departure, to.day);
  return Math.max(20, end - start);
}

/**
 * Calculates circular wait time assuming next-day service availability if leg 2 departs
 * earlier in the day than leg 1 arrival.
 */
function calculateTransferWait(leg1ArrHHMM: string, leg2DepHHMM: string): number {
  const [ah, am] = leg1ArrHHMM.split(':').map(Number);
  const [dh, dm] = leg2DepHHMM.split(':').map(Number);
  let wait = dh * 60 + dm - (ah * 60 + am);
  if (wait < 0) wait += 1440;
  return wait;
}

function getIndicativeAvailability(reliabilityScore: number, trainType: string) {
  if (trainType === 'Vande Bharat' || trainType === 'Shatabdi') {
    return 'Likely Available (Demo)' as const;
  }
  if (reliabilityScore >= 75) return 'Waitlist Risk (Demo)' as const;
  return 'Verify Live on IRCTC' as const;
}

export interface EmergencySearchRequest {
  originCode: string;
  destinationCode: string;
  originalTrainNumber?: string;
  travelDate?: string;
  minTransferMinutes?: number;
}

export interface EmergencySearchResponse {
  origin: ReturnType<typeof STATION_MAP.get> | null;
  destination: ReturnType<typeof STATION_MAP.get> | null;
  originalTrain: Train | null;
  originalDurationMin: number | null;
  activeDisruptions: RailwayDisruption[];
  alternatives: EmergencyAlternativeOption[];
  evaluatedInterchanges: string[];
  disclaimer: string;
  officialLinks: { ntes: string; irctc: string };
  generatedAt: string;
  isDemo: boolean;
}

export async function findEmergencyAlternatives(
  req: EmergencySearchRequest
): Promise<EmergencySearchResponse> {
  const provider = getRailProvider();
  const originCode = req.originCode.trim().toUpperCase();
  const destinationCode = req.destinationCode.trim().toUpperCase();
  const origTrainNum = req.originalTrainNumber?.trim() || '';
  const originStation = STATION_MAP.get(originCode) || null;
  const destStation = STATION_MAP.get(destinationCode) || null;

  const { disruptions } = await provider.getDisruptions();
  const originalTrain = origTrainNum
    ? TRAINS.find((t) => t.trainNumber === origTrainNum) || null
    : null;

  let originalDurationMin: number | null = null;
  if (originalTrain) {
    const oStop = originalTrain.stops.find((s) => s.stationCode === originCode);
    const dStop = originalTrain.stops.find((s) => s.stationCode === destinationCode);
    if (oStop && dStop) originalDurationMin = legDurationMin(oStop, dStop);
  }

  // Relevant disruptions affecting original train or corridor stations
  const activeDisruptions = disruptions.filter(
    (d) =>
      (origTrainNum && d.affectedTrains.includes(origTrainNum)) ||
      d.affectedStations.includes(originCode) ||
      d.affectedStations.includes(destinationCode)
  );

  // Pre-compute reliability scores for candidate trains
  const metricsCache = new Map<string, { score: number; avgDelay: number }>();
  for (const t of TRAINS) {
    const { history } = await provider.getTrainHistory(t);
    const m = computeTrainMetrics(history);
    metricsCache.set(t.trainNumber, { score: m.reliabilityScore, avgDelay: m.avgDelayMin });
  }

  const minTransferBase = Math.max(30, req.minTransferMinutes || 45);
  const options: EmergencyAlternativeOption[] = [];
  const evaluatedInterchanges = new Set<string>();

  if (originStation && destStation && originCode !== destinationCode) {
    // 1. Direct alternative trains (A -> B), excluding disrupted original train
    for (const t of TRAINS) {
      if (t.trainNumber === origTrainNum) continue;
      const oi = t.stops.findIndex((s) => s.stationCode === originCode);
      const di = t.stops.findIndex((s) => s.stationCode === destinationCode);
      if (oi === -1 || di === -1 || oi >= di) continue;

      const fromStop = t.stops[oi];
      const toStop = t.stops[di];
      const dur = legDurationMin(fromStop, toStop);
      const m = metricsCache.get(t.trainNumber) || { score: 70, avgDelay: 20 };
      const hasDisruption = disruptions.some((d) => d.affectedTrains.includes(t.trainNumber));
      const baseDur = originalDurationMin ?? dur;

      // Score favors reliability, zero transfers, and no active disruption
      const disruptionPenalty = hasDisruption ? 28 : 0;
      const timePenalty = Math.max(0, (dur - baseDur) / 25);
      const feasibilityScore = Math.max(
        30,
        Math.min(98, Math.round(m.score * 0.72 + 28 - disruptionPenalty - timePenalty))
      );

      options.push({
        id: `alt-direct-${t.trainNumber}`,
        rank: 0,
        type: 'direct',
        interchangeStation: null,
        legs: [
          {
            trainNumber: t.trainNumber,
            trainName: t.trainName,
            trainType: t.trainType,
            fromStation: originStation,
            toStation: destStation,
            departureTime: fromStop.departure || fromStop.arrival || '00:00',
            arrivalTime: toStop.arrival || toStop.departure || '00:00',
            departureDay: fromStop.day,
            arrivalDay: toStop.day,
            durationMin: dur,
            reliabilityScore: m.score,
            avgDelayMin: m.avgDelay,
            classes: t.classes,
            indicativeAvailability: getIndicativeAvailability(m.score, t.trainType),
            hasDisruption,
            officialStatusUrl: 'https://enquiry.indianrail.gov.in/mntes/',
          },
        ],
        transferWaitMin: 0,
        minFeasibleTransferMin: 0,
        transferBufferStatus: 'direct',
        totalDurationMin: dur,
        extraTimeComparedToOriginalMin: originalDurationMin ? dur - originalDurationMin : 0,
        feasibilityScore,
        numberOfTransfers: 0,
        eligibilityWarning:
          'Direct rebooking requires a fresh valid ticket or official IRCTC cancellation/refund rules. Do not board a reserved coach with a ticket issued for another train.',
        bookingDisclaimer:
          'Theoretical timetable option using demo data — verify live seat availability & running status before booking.',
        bookingUrl: 'https://www.irctc.co.in/nget/train-search',
        mapCoordinates: t.stops
          .slice(oi, di + 1)
          .map((s) => STATION_MAP.get(s.stationCode))
          .filter((s): s is NonNullable<typeof s> => Boolean(s))
          .map((s) => ({ lat: s.lat, lng: s.lng })),
      });
    }

    // 2. One-transfer interchange engine: A -> C -> B
    for (const leg1 of TRAINS) {
      if (leg1.trainNumber === origTrainNum) continue;
      const ai = leg1.stops.findIndex((s) => s.stationCode === originCode);
      if (ai === -1) continue;

      for (let ci1 = ai + 1; ci1 < leg1.stops.length; ci1++) {
        const cStop1 = leg1.stops[ci1];
        const cCode = cStop1.stationCode;
        if (cCode === destinationCode) continue;
        const cStation = STATION_MAP.get(cCode);
        if (!cStation || !cStation.isJunction) continue;

        evaluatedInterchanges.add(cCode);

        for (const leg2 of TRAINS) {
          if (leg2.trainNumber === leg1.trainNumber || leg2.trainNumber === origTrainNum) continue;
          const ci2 = leg2.stops.findIndex((s) => s.stationCode === cCode);
          const bi = leg2.stops.findIndex((s) => s.stationCode === destinationCode);
          if (ci2 === -1 || bi === -1 || ci2 >= bi) continue;

          const fromStop1 = leg1.stops[ai];
          const toStop2 = leg2.stops[bi];
          const cStop2 = leg2.stops[ci2];

          const leg1Arr = cStop1.arrival || cStop1.departure || '12:00';
          const leg2Dep = cStop2.departure || cStop2.arrival || '14:00';
          const waitMin = calculateTransferWait(leg1Arr, leg2Dep);

          // Skip unreasonable connections (< minimum transfer or > 14 hours waiting)
          const minRequired = cStation.platforms >= 10 ? Math.max(45, minTransferBase) : minTransferBase;
          if (waitMin < minRequired || waitMin > 840) continue;

          const d1 = legDurationMin(fromStop1, cStop1);
          const d2 = legDurationMin(cStop2, toStop2);
          const totalDurationMin = d1 + waitMin + d2;
          const m1 = metricsCache.get(leg1.trainNumber) || { score: 70, avgDelay: 20 };
          const m2 = metricsCache.get(leg2.trainNumber) || { score: 70, avgDelay: 20 };
          const combinedRel = Math.round(m1.score * 0.48 + m2.score * 0.52);

          // Account for leg 1 historical average delay eating into transfer buffer!
          const effectiveBuffer = waitMin - Math.round(m1.avgDelay * 0.6);
          const bufferStatus: 'comfortable' | 'tight' =
            effectiveBuffer >= 60 ? 'comfortable' : 'tight';

          const leg1Disrupted = disruptions.some((d) => d.affectedTrains.includes(leg1.trainNumber));
          const leg2Disrupted = disruptions.some((d) => d.affectedTrains.includes(leg2.trainNumber));

          const extraTime = originalDurationMin ? totalDurationMin - originalDurationMin : 0;
          const waitPenalty = waitMin > 240 ? Math.min(20, (waitMin - 240) / 20) : 0;
          const bufferPenalty = bufferStatus === 'tight' ? 14 : 0;
          const disruptionPenalty = (leg1Disrupted ? 22 : 0) + (leg2Disrupted ? 22 : 0);

          const feasibilityScore = Math.max(
            24,
            Math.min(
              92,
              Math.round(
                combinedRel * 0.72 +
                  16 -
                  waitPenalty -
                  bufferPenalty -
                  disruptionPenalty -
                  Math.max(0, extraTime / 60)
              )
            )
          );

          const leg1Coords = leg1.stops
            .slice(ai, ci1 + 1)
            .map((s) => STATION_MAP.get(s.stationCode))
            .filter((s): s is NonNullable<typeof s> => Boolean(s))
            .map((s) => ({ lat: s.lat, lng: s.lng }));
          const leg2Coords = leg2.stops
            .slice(ci2 + 1, bi + 1)
            .map((s) => STATION_MAP.get(s.stationCode))
            .filter((s): s is NonNullable<typeof s> => Boolean(s))
            .map((s) => ({ lat: s.lat, lng: s.lng }));

          options.push({
            id: `alt-ix-${leg1.trainNumber}-${cCode}-${leg2.trainNumber}`,
            rank: 0,
            type: 'interchange',
            interchangeStation: cStation,
            legs: [
              {
                trainNumber: leg1.trainNumber,
                trainName: leg1.trainName,
                trainType: leg1.trainType,
                fromStation: originStation,
                toStation: cStation,
                departureTime: fromStop1.departure || fromStop1.arrival || '00:00',
                arrivalTime: leg1Arr,
                departureDay: fromStop1.day,
                arrivalDay: cStop1.day,
                durationMin: d1,
                reliabilityScore: m1.score,
                avgDelayMin: m1.avgDelay,
                classes: leg1.classes,
                indicativeAvailability: getIndicativeAvailability(m1.score, leg1.trainType),
                hasDisruption: leg1Disrupted,
                officialStatusUrl: 'https://enquiry.indianrail.gov.in/mntes/',
              },
              {
                trainNumber: leg2.trainNumber,
                trainName: leg2.trainName,
                trainType: leg2.trainType,
                fromStation: cStation,
                toStation: destStation,
                departureTime: leg2Dep,
                arrivalTime: toStop2.arrival || toStop2.departure || '00:00',
                departureDay: cStop2.day,
                arrivalDay: toStop2.day,
                durationMin: d2,
                reliabilityScore: m2.score,
                avgDelayMin: m2.avgDelay,
                classes: leg2.classes,
                indicativeAvailability: getIndicativeAvailability(m2.score, leg2.trainType),
                hasDisruption: leg2Disrupted,
                officialStatusUrl: 'https://enquiry.indianrail.gov.in/mntes/',
              },
            ],
            transferWaitMin: waitMin,
            minFeasibleTransferMin: minRequired,
            transferBufferStatus: bufferStatus,
            totalDurationMin,
            extraTimeComparedToOriginalMin: extraTime,
            feasibilityScore,
            numberOfTransfers: 1,
            eligibilityWarning: `Separate tickets are required for ${leg1.trainNumber} (${originCode}→${cCode}) and ${leg2.trainNumber} (${cCode}→${destinationCode}). Never board a reserved train without valid ticket eligibility.`,
            bookingDisclaimer:
              'Demo interchange suggestion — verify live berth availability, exact platform transfer time, and NTES delays before booking.',
            bookingUrl: 'https://www.irctc.co.in/nget/train-search',
            mapCoordinates: [...leg1Coords, ...leg2Coords],
          });
        }
      }
    }
  }

  // Deduplicate similar interchanges (keep top 2 per interchange station) and rank
  const ranked = options
    .sort((a, b) => {
      if (b.feasibilityScore !== a.feasibilityScore) return b.feasibilityScore - a.feasibilityScore;
      return a.totalDurationMin - b.totalDurationMin;
    });

  const perBucket = new Map<string, number>();
  const finalOptions: EmergencyAlternativeOption[] = [];
  for (const opt of ranked) {
    const key = opt.type === 'direct' ? 'direct' : opt.interchangeStation?.code || 'ix';
    const count = perBucket.get(key) || 0;
    const limit = key === 'direct' ? 4 : 2;
    if (count >= limit) continue;
    perBucket.set(key, count + 1);
    finalOptions.push({ ...opt, rank: finalOptions.length + 1 });
    if (finalOptions.length >= 10) break;
  }

  return {
    origin: originStation,
    destination: destStation,
    originalTrain,
    originalDurationMin,
    activeDisruptions,
    alternatives: finalOptions,
    evaluatedInterchanges: Array.from(evaluatedInterchanges),
    disclaimer:
      'Emergency Alternative Engine evaluates theoretical connections across the demo timetable dataset. Always confirm live running status on NTES and seat eligibility on IRCTC before travelling.',
    officialLinks: {
      ntes: 'https://enquiry.indianrail.gov.in/mntes/',
      irctc: 'https://www.irctc.co.in/nget/train-search',
    },
    generatedAt: new Date().toISOString(),
    isDemo: true,
  };
}
