import { BehaviorEventType } from '@prisma/client';
import { RecommendationService } from './recommendations.module';

describe('AI-Powered Personalized Recommendation System', () => {
  const createMockAudit = () => ({
    logAction: jest.fn().mockResolvedValue(undefined),
  });

  describe('trackBehavior & Interest Learning', () => {
    it('tracks behavior and updates time-decayed interest profile when personalization is enabled', async () => {
      const mockPrisma: any = {
        user: {
          findUnique: jest.fn().mockResolvedValue({ id: 'u1', personalizationEnabled: true }),
        },
        advertisement: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'ad-1',
            productId: 'prod-teff',
            marketId: 'mkt-merkato',
            vendorProfileId: 'vend-1',
            product: { categoryId: 'cat-grains' },
          }),
        },
        userBehaviorEvent: {
          create: jest.fn().mockResolvedValue({ id: 'ev-1' }),
        },
        userInterestProfile: {
          findUnique: jest.fn().mockResolvedValue(null),
          upsert: jest.fn().mockResolvedValue({ id: 'prof-1' }),
        },
      };

      const service = new RecommendationService(mockPrisma, createMockAudit() as any);
      const res = await service.trackBehavior('u1', {
        eventType: BehaviorEventType.CLICK,
        advertisementId: 'ad-1',
        searchQuery: 'White Teff Merkato',
      });

      expect(res).toEqual({ tracked: true });
      expect(mockPrisma.userBehaviorEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'u1',
            eventType: BehaviorEventType.CLICK,
            productId: 'prod-teff',
            categoryId: 'cat-grains',
            marketId: 'mkt-merkato',
            vendorProfileId: 'vend-1',
            weight: 2.0,
          }),
        }),
      );
      expect(mockPrisma.userInterestProfile.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'u1' },
          create: expect.objectContaining({
            categoryWeights: { 'cat-grains': 2 },
            productWeights: { 'prod-teff': 2 },
            marketWeights: { 'mkt-merkato': 2 },
            vendorWeights: { 'vend-1': 2 },
            searchKeywords: expect.objectContaining({ white: 2, teff: 2, merkato: 2 }),
            totalInteractions: 1,
          }),
        }),
      );
    });

    it('respects user privacy and skips tracking when personalizationEnabled is false', async () => {
      const mockPrisma: any = {
        user: {
          findUnique: jest.fn().mockResolvedValue({ id: 'u1', personalizationEnabled: false }),
        },
        userBehaviorEvent: { create: jest.fn() },
        userInterestProfile: { upsert: jest.fn() },
      };

      const service = new RecommendationService(mockPrisma, createMockAudit() as any);
      const res = await service.trackBehavior('u1', {
        eventType: BehaviorEventType.SEARCH,
        searchQuery: 'Coffee beans',
      });

      expect(res).toEqual({ tracked: false, reason: 'personalization_disabled' });
      expect(mockPrisma.userBehaviorEvent.create).not.toHaveBeenCalled();
      expect(mockPrisma.userInterestProfile.upsert).not.toHaveBeenCalled();
    });
  });

  describe('getForYouRecommendations & Cold-Start Fallback', () => {
    const sampleAds = [
      {
        id: 'ad-coffee',
        productId: 'prod-coffee',
        marketId: 'mkt-1',
        vendorProfileId: 'vend-1',
        title: 'Yirgacheffe Washed Coffee',
        price: 680,
        previousPrice: 750,
        viewCount: 15,
        inquiryCount: 2,
        isPromoted: true,
        product: {
          id: 'prod-coffee',
          name: 'Coffee Beans',
          categoryId: 'cat-coffee',
          category: { id: 'cat-coffee', name: 'Coffee & Spices' },
          canonicalUnit: { symbol: 'kg' },
        },
        shop: {
          isGoldVerified: true,
          market: { id: 'mkt-1', name: 'Merkato', slug: 'merkato', city: 'Addis Ababa' },
        },
        vendorProfile: {
          id: 'vend-1',
          userId: 'vu-1',
          businessName: 'Highland Coffee Co',
          ratingAverage: 4.9,
        },
      },
      {
        id: 'ad-teff',
        productId: 'prod-teff',
        marketId: 'mkt-2',
        vendorProfileId: 'vend-2',
        title: 'Magna White Teff',
        price: 145,
        previousPrice: null,
        viewCount: 5,
        inquiryCount: 0,
        isPromoted: false,
        product: {
          id: 'prod-teff',
          name: 'White Teff',
          categoryId: 'cat-grains',
          category: { id: 'cat-grains', name: 'Grains & Cereals' },
          canonicalUnit: { symbol: 'kg' },
        },
        shop: {
          isGoldVerified: false,
          market: { id: 'mkt-2', name: 'Atikilt Tera', slug: 'atikilt-tera', city: 'Addis Ababa' },
        },
        vendorProfile: {
          id: 'vend-2',
          userId: 'vu-2',
          businessName: 'Shoa Grains',
          ratingAverage: 4.6,
        },
      },
    ];

    const sampleVendors = [
      {
        id: 'vend-1',
        userId: 'vu-1',
        businessName: 'Highland Coffee Co',
        ratingAverage: 4.9,
        totalReviews: 24,
        _count: { advertisements: 4, reviews: 24 },
        shops: [{ marketId: 'mkt-1', isGoldVerified: true, market: { name: 'Merkato', city: 'Addis Ababa' } }],
      },
    ];

    it('returns trending cold-start recommendations for anonymous users', async () => {
      const mockPrisma: any = {
        advertisement: { findMany: jest.fn().mockResolvedValue(sampleAds) },
        vendorProfile: { findMany: jest.fn().mockResolvedValue(sampleVendors) },
      };

      const service = new RecommendationService(mockPrisma, createMockAudit() as any);
      const feed = await service.getForYouRecommendations(undefined, 6);

      expect(feed.isColdStart).toBe(true);
      expect(feed.isPersonalized).toBe(false);
      expect(feed.recommendedProducts.length).toBe(2);
      expect(feed.recommendedSuppliers.length).toBe(1);
      expect(feed.marketOpportunities.length).toBe(1);
    });

    it('ranks personalized matches first based on user interest profile', async () => {
      const mockPrisma: any = {
        user: {
          findUnique: jest.fn().mockResolvedValue({ id: 'u1', personalizationEnabled: true }),
        },
        userInterestProfile: {
          findUnique: jest.fn().mockResolvedValue({
            userId: 'u1',
            totalInteractions: 8,
            categoryWeights: { 'cat-grains': 12 },
            productWeights: { 'prod-teff': 10 },
            marketWeights: { 'mkt-2': 8 },
            vendorWeights: { 'vend-2': 6 },
            searchKeywords: { teff: 7, white: 5 },
          }),
        },
        shoppingListItem: {
          findMany: jest.fn().mockResolvedValue([]),
        },
        advertisement: { findMany: jest.fn().mockResolvedValue(sampleAds) },
        vendorProfile: { findMany: jest.fn().mockResolvedValue(sampleVendors) },
      };

      const service = new RecommendationService(mockPrisma, createMockAudit() as any);
      const feed = await service.getForYouRecommendations('u1', 6);

      expect(feed.isPersonalized).toBe(true);
      expect(feed.isColdStart).toBe(false);
      expect(feed.recommendedProducts[0].id).toBe('ad-teff');
      expect(feed.recommendedProducts[0].reasons.join(' ')).toContain('Grains & Cereals');
    });
  });

  describe('Privacy Controls & History Reset', () => {
    it('resets behavior events, clears profile weights, and logs an audit entry', async () => {
      const deleteMany = jest.fn().mockResolvedValue({ count: 14 });
      const upsert = jest.fn().mockResolvedValue({ userId: 'u1', totalInteractions: 0 });
      const mockPrisma: any = {
        $transaction: jest.fn((cb: any) =>
          cb({
            userBehaviorEvent: { deleteMany },
            userInterestProfile: { upsert },
          }),
        ),
      };
      const mockAudit = createMockAudit();

      const service = new RecommendationService(mockPrisma, mockAudit as any);
      const res = await service.resetRecommendationHistory('u1');

      expect(res.success).toBe(true);
      expect(deleteMany).toHaveBeenCalledWith({ where: { userId: 'u1' } });
      expect(upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'u1' },
          update: expect.objectContaining({
            categoryWeights: {},
            productWeights: {},
            totalInteractions: 0,
          }),
        }),
      );
      expect(mockAudit.logAction).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'u1',
          action: 'RECOMMENDATION_HISTORY_RESET',
        }),
      );
    });
  });
});
