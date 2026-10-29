/**
 * Computes the statistical median of a numeric dataset.
 */
export function calculateMedian(values: number[]): number {
  if (!values || values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 !== 0) {
    return sorted[mid];
  }
  return Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
}

/**
 * Computes Interquartile Range (IQR) and outlier detection boundaries.
 */
export function calculateIQR(values: number[]): {
  q1: number;
  q3: number;
  iqr: number;
  lowerBound: number;
  upperBound: number;
} {
  if (!values || values.length < 4) {
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 0;
    return {
      q1: min,
      q3: max,
      iqr: max - min,
      lowerBound: Math.max(1, min * 0.4),
      upperBound: max * 2.5,
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  const lowerHalf = sorted.length % 2 === 0 ? sorted.slice(0, mid) : sorted.slice(0, mid);
  const upperHalf = sorted.length % 2 === 0 ? sorted.slice(mid) : sorted.slice(mid + 1);

  const q1 = calculateMedian(lowerHalf);
  const q3 = calculateMedian(upperHalf);
  const iqr = Number((q3 - q1).toFixed(2));

  // Generous 1.5x IQR boundary to allow genuine market fluctuations while catching typos
  const lowerBound = Math.max(1, Number((q1 - 1.5 * iqr).toFixed(2)));
  const upperBound = Number((q3 + 1.5 * iqr).toFixed(2));

  return { q1, q3, iqr, lowerBound, upperBound };
}

/**
 * Checks whether a candidate price represents an anomaly compared to recent observations.
 */
export function isOutlier(price: number, historicalPrices: number[]): boolean {
  if (!historicalPrices || historicalPrices.length < 3) {
    // Insufficient sample to definitively declare an outlier mathematically
    return false;
  }
  const { lowerBound, upperBound } = calculateIQR(historicalPrices);
  return price < lowerBound || price > upperBound;
}

/**
 * Flags candidate duplicates:
 * Same contributor, same product, same market, and observation date within 24 hours.
 */
export function isDuplicateCandidate(
  existingReports: Array<{
    contributorId: string;
    productId: string;
    marketId: string;
    observationDate: string | Date;
  }>,
  candidate: {
    contributorId: string;
    productId: string;
    marketId: string;
    observationDate: string | Date;
  }
): boolean {
  const candidateTime = new Date(candidate.observationDate).getTime();
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  return existingReports.some((report) => {
    if (
      report.contributorId === candidate.contributorId &&
      report.productId === candidate.productId &&
      report.marketId === candidate.marketId
    ) {
      const existingTime = new Date(report.observationDate).getTime();
      return Math.abs(candidateTime - existingTime) <= ONE_DAY_MS;
    }
    return false;
  });
}

/**
 * Flags sparse data (less than 3 observations).
 */
export function isSparseSample(count: number): boolean {
  return count < 3;
}

/**
 * Flags outdated observations (older than 14 days by default).
 */
export function isOutdatedObservation(
  date: string | Date,
  thresholdDays: number = 14,
  nowDate: Date = new Date()
): boolean {
  const obsTime = new Date(date).getTime();
  const diffDays = (nowDate.getTime() - obsTime) / (1000 * 60 * 60 * 24);
  return diffDays > thresholdDays;
}
