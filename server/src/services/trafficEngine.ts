import { getRoadProvider } from '../adapters/roadProvider.js';
import { getWeatherForCorridor } from '../adapters/weatherProvider.js';
import { DAY_NAMES, TIME_SLOTS } from '../data/demoRoadData.js';
import type {
  CongestionLevel,
  DepartureWindowOption,
  TrafficAnalysis,
  TrafficObservation,
} from '../types.js';

function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToHHMM(total: number): string {
  const wrapped = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function format12h(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function nearestSlot(hhmm: string): string {
  const target = hhmmToMinutes(hhmm);
  let best = TIME_SLOTS[0];
  let bestDiff = Infinity;
  for (const s of TIME_SLOTS) {
    const diff = Math.abs(hhmmToMinutes(s) - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = s;
    }
  }
  return best;
}

function classifyCongestion(delayRatio: number): CongestionLevel {
  if (delayRatio < 0.12) return 'low';
  if (delayRatio < 0.28) return 'moderate';
  if (delayRatio < 0.45) return 'high';
  return 'severe';
}

function computeStats(samples: TrafficObservation[]) {
  if (!samples.length) {
    return { meanDuration: 0, meanDelay: 0, meanSpeed: 0, stdDev: 0 };
  }
  const n = samples.length;
  const meanDuration = samples.reduce((a, b) => a + b.durationMin, 0) / n;
  const meanDelay = samples.reduce((a, b) => a + b.delayMin, 0) / n;
  const meanSpeed = samples.reduce((a, b) => a + b.avgSpeedKmh, 0) / n;
  const variance = samples.reduce((a, b) => a + (b.durationMin - meanDuration) ** 2, 0) / n;
  return {
    meanDuration,
    meanDelay,
    meanSpeed,
    stdDev: Math.sqrt(variance),
  };
}

function predictAtTime(
  observations: TrafficObservation[],
  baseDurationMin: number,
  distanceKm: number,
  targetTime: string,
  isWeekend: boolean,
  exactDow: number
) {
  const slot = nearestSlot(targetTime);
  const slotMinutes = hhmmToMinutes(slot);
  const targetMinutes = hhmmToMinutes(targetTime);

  // Filter strictly by weekday vs weekend parity (Monday != Sunday!)
  const matched = observations.filter((o) => o.isWeekend === isWeekend && o.timeSlot === slot);
  // Secondary weight: exact same day-of-week gets 2x weight
  let weightSum = 0;
  let durationSum = 0;
  let delaySum = 0;
  for (const o of matched) {
    const w = o.dayOfWeek === exactDow ? 2.0 : 1.0;
    weightSum += w;
    durationSum += o.durationMin * w;
    delaySum += o.delayMin * w;
  }

  // Slight interpolation nudge when requested time sits between slots
  const offset = targetMinutes - slotMinutes;
  let interpAdj = 0;
  if (Math.abs(offset) >= 15) {
    const neighborIdx = TIME_SLOTS.indexOf(slot) + (offset > 0 ? 1 : -1);
    if (neighborIdx >= 0 && neighborIdx < TIME_SLOTS.length) {
      const neighborSlot = TIME_SLOTS[neighborIdx];
      const neighborMatched = observations.filter(
        (o) => o.isWeekend === isWeekend && o.timeSlot === neighborSlot
      );
      if (neighborMatched.length) {
        const nMean =
          neighborMatched.reduce((a, b) => a + b.durationMin, 0) / neighborMatched.length;
        const currMean = durationSum / Math.max(weightSum, 1);
        const span = Math.abs(hhmmToMinutes(neighborSlot) - slotMinutes) || 60;
        interpAdj = (nMean - currMean) * Math.min(0.65, Math.abs(offset) / span);
      }
    }
  }

  const predictedDuration = Math.max(
    baseDurationMin,
    Math.round(durationSum / Math.max(weightSum, 1) + interpAdj)
  );
  const predictedDelay = Math.max(0, predictedDuration - baseDurationMin);
  const avgSpeedKmh = Number((distanceKm / (predictedDuration / 60)).toFixed(1));
  const stats = computeStats(matched);
  const cv = stats.stdDev / Math.max(stats.meanDuration, 1);
  const confidencePct = Math.max(52, Math.min(94, Math.round((1 - cv * 2.4) * 100)));

  return {
    durationMin: predictedDuration,
    delayMin: predictedDelay,
    avgSpeedKmh,
    congestionLevel: classifyCongestion(predictedDelay / baseDurationMin),
    confidencePct,
    sampleCount: matched.length,
    stdDev: stats.stdDev,
    nearestSlot: slot,
    rawMeanDelay: Math.round(delaySum / Math.max(weightSum, 1)),
  };
}

export async function analyzeRoadRoute(
  routeId: string,
  targetDate?: string,
  targetTime?: string
): Promise<TrafficAnalysis | null> {
  const provider = getRoadProvider();
  const { route, alternatives, meta } = await provider.getRouteById(routeId);
  if (!route) return null;

  const { observations } = await provider.getObservations(routeId);
  const weather = await getWeatherForCorridor(route.corridorKey);

  const now = new Date();
  const dateStr =
    targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate)
      ? targetDate
      : now.toISOString().slice(0, 10);
  const parsedDate = new Date(`${dateStr}T12:00:00`);
  const exactDow = Number.isNaN(parsedDate.getTime()) ? now.getDay() : parsedDate.getDay();
  const isWeekendTarget = exactDow === 0 || exactDow === 6;
  const timeStr = targetTime && /^\d{2}:\d{2}$/.test(targetTime) ? targetTime : '18:30';

  const pred = predictAtTime(
    observations,
    route.baseDurationMin,
    route.distanceKm,
    timeStr,
    isWeekendTarget,
    exactDow
  );

  // Build 7-day rolling trend at the matched time slot
  const uniqueDates = Array.from(new Set(observations.map((o) => o.observedDate)))
    .sort()
    .slice(-7);

  const sevenDayTrend = uniqueDates.map((d) => {
    const match =
      observations.find((o) => o.observedDate === d && o.timeSlot === pred.nearestSlot) ||
      observations.find((o) => o.observedDate === d)!;
    const dt = new Date(`${d}T12:00:00`);
    const dayName = DAY_NAMES[dt.getDay()];
    return {
      date: d,
      label: `${dayName} ${d.slice(5)}`,
      dayName,
      isWeekend: match.isWeekend,
      durationMin: match.durationMin,
      delayMin: match.delayMin,
      avgSpeedKmh: match.avgSpeedKmh,
      congestionLevel: match.congestionLevel,
      weather: match.weather,
    };
  });

  // Weekday vs Weekend comparison across time slots
  const weekdayVsWeekend = TIME_SLOTS.map((slot) => {
    const wk = observations.filter((o) => !o.isWeekend && o.timeSlot === slot);
    const we = observations.filter((o) => o.isWeekend && o.timeSlot === slot);
    const wkStats = computeStats(wk);
    const weStats = computeStats(we);
    return {
      timeSlot: slot,
      weekdayAvgMin: Math.round(wkStats.meanDuration),
      weekendAvgMin: Math.round(weStats.meanDuration),
      weekdayDelayMin: Math.round(wkStats.meanDelay),
      weekendDelayMin: Math.round(weStats.meanDelay),
    };
  });

  // Peak congestion period strictly for target parity (weekday vs weekend)
  const peakEntry = weekdayVsWeekend.reduce((best, cur) => {
    const curVal = isWeekendTarget ? cur.weekendDelayMin : cur.weekdayDelayMin;
    const bestVal = isWeekendTarget ? best.weekendDelayMin : best.weekdayDelayMin;
    return curVal > bestVal ? cur : best;
  }, weekdayVsWeekend[0]);
  const peakEnd = minutesToHHMM(hhmmToMinutes(peakEntry.timeSlot) + 60);

  // Alternative departure windows around selected time (-120, -60, 0, +60, +120 min)
  const offsets = [-120, -60, 0, 60, 120];
  const rawWindows: DepartureWindowOption[] = offsets.map((off) => {
    const slot = minutesToHHMM(hhmmToMinutes(timeStr) + off);
    const p = predictAtTime(
      observations,
      route.baseDurationMin,
      route.distanceKm,
      slot,
      isWeekendTarget,
      exactDow
    );
    return {
      timeSlot: slot,
      label: format12h(slot),
      predictedDurationMin: p.durationMin,
      predictedDelayMin: p.delayMin,
      congestionLevel: p.congestionLevel,
      confidencePct: p.confidencePct,
      isSelected: off === 0,
      isRecommended: false,
      deltaFromSelectedMin: p.durationMin - pred.durationMin,
    };
  });

  const bestWindow = rawWindows.reduce((best, w) =>
    w.predictedDurationMin < best.predictedDurationMin ? w : best
  );
  bestWindow.isRecommended = true;

  // Overall 7-day summary metrics
  const last7All = observations.filter((o) => uniqueDates.includes(o.observedDate));
  const last7Stats = computeStats(last7All);
  const volatilityRatio = pred.stdDev / Math.max(route.baseDurationMin, 1);
  const reliabilityScore = Math.max(
    45,
    Math.min(97, Math.round(98 - (pred.delayMin / route.baseDurationMin) * 45 - volatilityRatio * 90))
  );
  const reliabilityTier =
    reliabilityScore >= 80 ? 'Reliable' : reliabilityScore >= 62 ? 'Moderate' : 'Volatile';

  const currentDelay = Math.max(0, route.currentDurationMin - route.baseDurationMin);
  const currentSpeed = Number((route.distanceKm / (route.currentDurationMin / 60)).toFixed(1));

  return {
    route,
    alternativeRoutes: alternatives,
    targetDate: dateStr,
    targetDayName: DAY_NAMES[exactDow],
    isWeekendTarget,
    targetTime: timeStr,
    currentConditions: {
      durationMin: route.currentDurationMin,
      delayMin: currentDelay,
      avgSpeedKmh: currentSpeed,
      congestionLevel: route.currentCongestion,
      weather: weather.condition,
      provenance: 'demo',
    },
    prediction: {
      durationMin: pred.durationMin,
      delayMin: pred.delayMin,
      avgSpeedKmh: pred.avgSpeedKmh,
      congestionLevel: pred.congestionLevel,
      confidencePct: pred.confidencePct,
      sampleCount: pred.sampleCount,
      comparedGroup: isWeekendTarget
        ? `Comparable weekends (Sat–Sun) near ${format12h(pred.nearestSlot)}`
        : `Comparable weekdays (Mon–Fri) near ${format12h(pred.nearestSlot)}`,
      modelLabel: 'Weekday-parity weighted slot predictor (demo dataset)',
      provenance: 'predicted',
    },
    summary: {
      sevenDayAvgDurationMin: Math.round(last7Stats.meanDuration),
      sevenDayAvgDelayMin: Math.round(last7Stats.meanDelay),
      peakCongestionPeriod: `${format12h(peakEntry.timeSlot)} – ${format12h(peakEnd)}`,
      reliabilityScore,
      reliabilityTier,
    },
    sevenDayTrend,
    weekdayVsWeekend,
    departureWindows: rawWindows,
    weatherForecast: weather,
    meta,
  };
}
