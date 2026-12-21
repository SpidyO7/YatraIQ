import { getRailProvider } from '../adapters/railProvider.js';
import type { Train, TrainPerformance, TrainRunningRecord } from '../types.js';

export function computeTrainMetrics(history: TrainRunningRecord[]) {
  const totalRuns = history.length || 1;
  const cancellations = history.filter((r) => r.cancelled).length;
  const diversions = history.filter((r) => r.diverted).length;
  const operating = history.filter((r) => !r.cancelled);

  const avgDelayMin = operating.length
    ? Math.round(operating.reduce((a, b) => a + b.delayMin, 0) / operating.length)
    : 0;
  const maxDelayMin = operating.length
    ? Math.max(...operating.map((r) => r.delayMin))
    : 0;
  const onTimeRuns = operating.filter((r) => r.delayMin <= 15).length;
  const otpPct = Math.round((onTimeRuns / totalRuns) * 100);

  const delayPenalty = Math.min(45, avgDelayMin * 0.65);
  const cancelPenalty = Math.min(40, (cancellations / totalRuns) * 100 * 0.8);
  const divertPenalty = Math.min(15, (diversions / totalRuns) * 100 * 0.35);
  const reliabilityScore = Math.max(
    0,
    Math.min(100, Math.round(100 - delayPenalty - cancelPenalty - divertPenalty))
  );

  const reliabilityTier: 'Reliable' | 'Moderate' | 'Volatile' =
    reliabilityScore >= 80 ? 'Reliable' : reliabilityScore >= 60 ? 'Moderate' : 'Volatile';

  // Simple trend comparison: first half vs second half of 7-day window
  const mid = Math.floor(operating.length / 2);
  const earlyAvg =
    mid > 0 ? operating.slice(0, mid).reduce((a, b) => a + b.delayMin, 0) / mid : avgDelayMin;
  const lateSlice = operating.slice(mid);
  const lateAvg = lateSlice.length
    ? lateSlice.reduce((a, b) => a + b.delayMin, 0) / lateSlice.length
    : avgDelayMin;
  const trendDirection: 'improving' | 'stable' | 'worsening' =
    lateAvg < earlyAvg - 6 ? 'improving' : lateAvg > earlyAvg + 6 ? 'worsening' : 'stable';

  return {
    totalRuns: history.length,
    avgDelayMin,
    maxDelayMin,
    otpPct,
    cancellations,
    diversions,
    reliabilityScore,
    reliabilityTier,
    trendDirection,
  };
}

export async function getTrainPerformance(trainNumber: string): Promise<TrainPerformance | null> {
  const provider = getRailProvider();
  const { train, meta } = await provider.getTrainByNumber(trainNumber);
  if (!train) return null;

  const { history } = await provider.getTrainHistory(train);
  const { disruptions } = await provider.getDisruptions({ trainNumber: train.trainNumber });
  const metrics = computeTrainMetrics(history);

  return {
    train,
    history,
    metrics,
    activeDisruptions: disruptions,
    officialStatusUrl: `https://enquiry.indianrail.gov.in/mntes/`,
    bookingUrl: `https://www.irctc.co.in/nget/train-search`,
    meta,
  };
}

export async function summarizeTrainList(trains: Train[]) {
  const provider = getRailProvider();
  const { disruptions } = await provider.getDisruptions();
  const results = await Promise.all(
    trains.map(async (train) => {
      const { history } = await provider.getTrainHistory(train);
      const metrics = computeTrainMetrics(history);
      const activeDisruptions = disruptions.filter((d) =>
        d.affectedTrains.includes(train.trainNumber)
      );
      return { train, metrics, activeDisruptions };
    })
  );
  return results;
}
