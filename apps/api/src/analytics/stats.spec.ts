import {
  calculateMedian,
  calculateIQR,
  isOutlier,
  isDuplicateCandidate,
  isSparseSample,
  isOutdatedObservation,
} from '@marketlens/shared';

describe('Statistical Analytics & Outlier Detection Logic', () => {
  describe('calculateMedian', () => {
    it('should return 0 for empty array', () => {
      expect(calculateMedian([])).toBe(0);
    });

    it('should return the single element for 1-element array', () => {
      expect(calculateMedian([45])).toBe(45);
    });

    it('should calculate median for odd sample size', () => {
      // sorted: [40, 50, 60] -> 50
      expect(calculateMedian([60, 40, 50])).toBe(50);
    });

    it('should calculate average of two middle elements for even sample size', () => {
      // sorted: [40, 50, 60, 70] -> (50 + 60) / 2 = 55
      expect(calculateMedian([70, 40, 60, 50])).toBe(55);
    });
  });

  describe('calculateIQR and isOutlier', () => {
    it('should calculate expected IQR for typical market distribution', () => {
      const prices = [45, 48, 50, 52, 55, 58, 60];
      const result = calculateIQR(prices);
      expect(result.q1).toBe(48);
      expect(result.q3).toBe(58);
      expect(result.iqr).toBe(10);
      expect(result.lowerBound).toBeLessThanOrEqual(result.q1);
      expect(result.upperBound).toBeGreaterThanOrEqual(result.q3);
    });

    it('should flag extreme low outlier', () => {
      const historical = [48, 50, 52, 54, 55, 58, 60];
      // 5 ETB is way below 10% of normal market price
      expect(isOutlier(5, historical)).toBe(true);
    });

    it('should flag extreme high outlier', () => {
      const historical = [48, 50, 52, 54, 55, 58, 60];
      // 250 ETB is way above normal market price
      expect(isOutlier(250, historical)).toBe(true);
    });

    it('should not flag a normal price within bounds', () => {
      const historical = [48, 50, 52, 54, 55, 58, 60];
      expect(isOutlier(53, historical)).toBe(false);
    });

    it('should not flag outlier when sample size is too small (< 3)', () => {
      expect(isOutlier(5, [50, 55])).toBe(false);
    });
  });

  describe('isDuplicateCandidate', () => {
    const existing = [
      {
        contributorId: 'user-1',
        productId: 'prod-1',
        marketId: 'mkt-1',
        observationDate: new Date('2026-10-29T10:00:00Z'),
      },
    ];

    it('should flag same contributor, same product, same market within 24 hours as candidate duplicate', () => {
      const candidate = {
        contributorId: 'user-1',
        productId: 'prod-1',
        marketId: 'mkt-1',
        observationDate: new Date('2026-10-29T14:30:00Z'),
      };
      expect(isDuplicateCandidate(existing, candidate)).toBe(true);
    });

    it('should NOT flag if different contributor', () => {
      const candidate = {
        contributorId: 'user-2',
        productId: 'prod-1',
        marketId: 'mkt-1',
        observationDate: new Date('2026-10-29T14:30:00Z'),
      };
      expect(isDuplicateCandidate(existing, candidate)).toBe(false);
    });

    it('should NOT flag if different market', () => {
      const candidate = {
        contributorId: 'user-1',
        productId: 'prod-1',
        marketId: 'mkt-2',
        observationDate: new Date('2026-10-29T14:30:00Z'),
      };
      expect(isDuplicateCandidate(existing, candidate)).toBe(false);
    });

    it('should NOT flag if observation is several days later', () => {
      const candidate = {
        contributorId: 'user-1',
        productId: 'prod-1',
        marketId: 'mkt-1',
        observationDate: new Date('2026-11-05T10:00:00Z'),
      };
      expect(isDuplicateCandidate(existing, candidate)).toBe(false);
    });
  });

  describe('Freshness & Sparsity indicators', () => {
    it('should flag sparse sample when count < 3', () => {
      expect(isSparseSample(1)).toBe(true);
      expect(isSparseSample(2)).toBe(true);
      expect(isSparseSample(3)).toBe(false);
      expect(isSparseSample(5)).toBe(false);
    });

    it('should flag observation as outdated when older than threshold', () => {
      const now = new Date('2026-10-30T00:00:00Z');
      const freshDate = new Date('2026-10-25T00:00:00Z'); // 5 days ago
      const oldDate = new Date('2026-10-10T00:00:00Z'); // 20 days ago

      expect(isOutdatedObservation(freshDate, 14, now)).toBe(false);
      expect(isOutdatedObservation(oldDate, 14, now)).toBe(true);
    });
  });
});
