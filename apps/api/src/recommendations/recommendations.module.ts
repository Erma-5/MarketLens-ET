import {
  Module,
  Global,
  Injectable,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtService } from '@nestjs/jwt';
import { IsString, IsOptional, IsEnum, IsBoolean, MaxLength } from 'class-validator';
import { BehaviorEventType } from '@prisma/client';
import { Request } from 'express';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

const EVENT_WEIGHTS: Record<BehaviorEventType, number> = {
  VIEW: 1.0,
  SEARCH: 1.5,
  CLICK: 2.0,
  FAVORITE: 4.0,
  SHOPPING_LIST_ADD: 4.5,
  MESSAGE_SENT: 5.0,
  INQUIRY: 6.0,
  OFFER_SENT: 6.5,
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'etb', 'per', 'buy', 'sell', 'market', 'price',
]);

function tokenize(text?: string | null): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
    .slice(0, 15);
}

function applyDecayAndCap(
  map: Record<string, number>,
  decayFactor: number,
  maxKeys = 40,
): Record<string, number> {
  const entries = Object.entries(map || {})
    .map(([k, v]) => [k, Number((v * decayFactor).toFixed(4))] as [string, number])
    .filter(([, v]) => v >= 0.05)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxKeys);
  return Object.fromEntries(entries);
}

export class TrackBehaviorDto {
  @IsEnum(BehaviorEventType)
  eventType!: BehaviorEventType;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  searchQuery?: string;

  @IsOptional()
  @IsString()
  productId?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  marketId?: string;

  @IsOptional()
  @IsString()
  vendorProfileId?: string;

  @IsOptional()
  @IsString()
  advertisementId?: string;
}

@Injectable()
export class RecommendationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Records a user behavioral signal and updates their time-decayed interest profile.
   */
  async trackBehavior(userId: string | undefined, dto: TrackBehaviorDto) {
    if (!userId) return { tracked: false, reason: 'anonymous' };

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, personalizationEnabled: true },
    });
    if (!user || !user.personalizationEnabled) {
      return { tracked: false, reason: 'personalization_disabled' };
    }

    let resolvedProductId = dto.productId;
    let resolvedCategoryId = dto.categoryId;
    let resolvedMarketId = dto.marketId;
    let resolvedVendorId = dto.vendorProfileId;

    if (dto.advertisementId && (!resolvedProductId || !resolvedCategoryId || !resolvedMarketId || !resolvedVendorId)) {
      const ad = await this.prisma.advertisement.findUnique({
        where: { id: dto.advertisementId },
        include: { product: { select: { categoryId: true } } },
      });
      if (ad) {
        resolvedProductId = resolvedProductId || ad.productId;
        resolvedCategoryId = resolvedCategoryId || ad.product.categoryId;
        resolvedMarketId = resolvedMarketId || ad.marketId;
        resolvedVendorId = resolvedVendorId || ad.vendorProfileId;
      }
    } else if (resolvedProductId && !resolvedCategoryId) {
      const prod = await this.prisma.product.findUnique({
        where: { id: resolvedProductId },
        select: { categoryId: true },
      });
      if (prod) resolvedCategoryId = prod.categoryId;
    }

    const weight = EVENT_WEIGHTS[dto.eventType] || 1.0;

    await this.prisma.userBehaviorEvent.create({
      data: {
        userId,
        eventType: dto.eventType,
        searchQuery: dto.searchQuery?.trim() || null,
        productId: resolvedProductId || null,
        categoryId: resolvedCategoryId || null,
        marketId: resolvedMarketId || null,
        vendorProfileId: resolvedVendorId || null,
        advertisementId: dto.advertisementId || null,
        weight,
      },
    });

    await this.updateInterestProfileIncrementally(userId, {
      weight,
      searchQuery: dto.searchQuery,
      productId: resolvedProductId,
      categoryId: resolvedCategoryId,
      marketId: resolvedMarketId,
      vendorProfileId: resolvedVendorId,
    });

    return { tracked: true };
  }

  private async updateInterestProfileIncrementally(
    userId: string,
    signal: {
      weight: number;
      searchQuery?: string;
      productId?: string;
      categoryId?: string;
      marketId?: string;
      vendorProfileId?: string;
    },
  ) {
    const existing = await this.prisma.userInterestProfile.findUnique({
      where: { userId },
    });

    const now = Date.now();
    const daysElapsed = existing
      ? Math.max(0, (now - existing.updatedAt.getTime()) / (1000 * 60 * 60 * 24))
      : 0;
    // Exponential time decay (~5% per day) so shifting interests adapt naturally
    const decay = Math.exp(-0.05 * daysElapsed);

    const categoryWeights = applyDecayAndCap(
      (existing?.categoryWeights as Record<string, number>) || {},
      decay,
    );
    const productWeights = applyDecayAndCap(
      (existing?.productWeights as Record<string, number>) || {},
      decay,
    );
    const marketWeights = applyDecayAndCap(
      (existing?.marketWeights as Record<string, number>) || {},
      decay,
    );
    const vendorWeights = applyDecayAndCap(
      (existing?.vendorWeights as Record<string, number>) || {},
      decay,
    );
    const searchKeywords = applyDecayAndCap(
      (existing?.searchKeywords as Record<string, number>) || {},
      decay,
    );

    if (signal.categoryId) {
      categoryWeights[signal.categoryId] = (categoryWeights[signal.categoryId] || 0) + signal.weight;
    }
    if (signal.productId) {
      productWeights[signal.productId] = (productWeights[signal.productId] || 0) + signal.weight;
    }
    if (signal.marketId) {
      marketWeights[signal.marketId] = (marketWeights[signal.marketId] || 0) + signal.weight;
    }
    if (signal.vendorProfileId) {
      vendorWeights[signal.vendorProfileId] =
        (vendorWeights[signal.vendorProfileId] || 0) + signal.weight;
    }
    for (const token of tokenize(signal.searchQuery)) {
      searchKeywords[token] = (searchKeywords[token] || 0) + signal.weight;
    }

    await this.prisma.userInterestProfile.upsert({
      where: { userId },
      create: {
        userId,
        categoryWeights,
        productWeights,
        marketWeights,
        vendorWeights,
        searchKeywords,
        totalInteractions: 1,
      },
      update: {
        categoryWeights,
        productWeights,
        marketWeights,
        vendorWeights,
        searchKeywords,
        totalInteractions: { increment: 1 },
      },
    });
  }

  /**
   * Bootstraps an interest profile from real historical DB records (watchlists, inquiries, offers, views)
   * if the user hasn't generated explicit behavior events yet.
   */
  private async bootstrapProfileFromHistory(userId: string) {
    const [watchlists, inquiries, offers, views] = await Promise.all([
      this.prisma.watchlist.findMany({
        where: { userId },
        include: { product: { select: { id: true, categoryId: true } } },
        take: 20,
      }),
      this.prisma.b2BInquiry.findMany({
        where: { userId },
        include: { product: { select: { id: true, categoryId: true } } },
        take: 20,
      }),
      this.prisma.purchaseOffer.findMany({
        where: { senderId: userId },
        include: { product: { select: { id: true, categoryId: true } } },
        take: 20,
      }),
      this.prisma.productView.findMany({
        where: { userId },
        include: { product: { select: { id: true, categoryId: true } } },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);

    const categoryWeights: Record<string, number> = {};
    const productWeights: Record<string, number> = {};
    let total = 0;

    const addSignal = (pid: string, cid: string, w: number) => {
      productWeights[pid] = (productWeights[pid] || 0) + w;
      categoryWeights[cid] = (categoryWeights[cid] || 0) + w;
      total++;
    };

    for (const w of watchlists) addSignal(w.productId, w.product.categoryId, EVENT_WEIGHTS.FAVORITE);
    for (const i of inquiries) addSignal(i.productId, i.product.categoryId, EVENT_WEIGHTS.INQUIRY);
    for (const o of offers) addSignal(o.productId, o.product.categoryId, EVENT_WEIGHTS.OFFER_SENT);
    for (const v of views) addSignal(v.productId, v.product.categoryId, EVENT_WEIGHTS.VIEW);

    return this.prisma.userInterestProfile.upsert({
      where: { userId },
      create: {
        userId,
        categoryWeights,
        productWeights,
        marketWeights: {},
        vendorWeights: {},
        searchKeywords: {},
        totalInteractions: total,
      },
      update: {
        categoryWeights,
        productWeights,
        totalInteractions: total,
      },
    });
  }

  /**
   * Generates TikTok-style personalized recommendations (Products, Suppliers, Market Opportunities)
   * with automatic cold-start fallback to real popular/trending MarketLens ET data.
   */
  async getForYouRecommendations(userId?: string, limit = 8) {
    let profile: any = null;
    let personalizationEnabled = true;

    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, personalizationEnabled: true },
      });
      personalizationEnabled = user?.personalizationEnabled ?? true;

      if (personalizationEnabled) {
        profile = await this.prisma.userInterestProfile.findUnique({
          where: { userId },
        });
        if (!profile) {
          profile = await this.bootstrapProfileFromHistory(userId);
        }
      }
    }

    const isColdStart =
      !userId || !personalizationEnabled || !profile || profile.totalInteractions < 2;

    const catW = (profile?.categoryWeights as Record<string, number>) || {};
    const prodW = (profile?.productWeights as Record<string, number>) || {};
    const mktW = (profile?.marketWeights as Record<string, number>) || {};
    const vendW = (profile?.vendorWeights as Record<string, number>) || {};
    const kwW = (profile?.searchKeywords as Record<string, number>) || {};

    const maxCat = Math.max(1, ...Object.values(catW));
    const maxProd = Math.max(1, ...Object.values(prodW));
    const maxMkt = Math.max(1, ...Object.values(mktW));
    const maxVend = Math.max(1, ...Object.values(vendW));
    const maxKw = Math.max(1, ...Object.values(kwW));

    // Fetch real active advertisements & verified vendors
    const activeAds = await this.prisma.advertisement.findMany({
      where: { status: 'ACTIVE' },
      include: {
        product: { include: { canonicalUnit: true, category: true } },
        shop: { include: { market: true } },
        vendorProfile: true,
      },
      orderBy: [{ viewCount: 'desc' }, { createdAt: 'desc' }],
      take: 80,
    });

    // Collaborative co-occurrence from ShoppingListItem for user's top products
    const coOccurringProductIds = new Set<string>();
    const topUserProdIds = Object.entries(prodW)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id]) => id);

    if (!isColdStart && topUserProdIds.length > 0) {
      const listRefs = await this.prisma.shoppingListItem.findMany({
        where: { productId: { in: topUserProdIds } },
        select: { shoppingListId: true },
        take: 25,
      });
      const listIds = listRefs.map((l) => l.shoppingListId);
      if (listIds.length > 0) {
        const peerItems = await this.prisma.shoppingListItem.findMany({
          where: {
            shoppingListId: { in: listIds },
            productId: { notIn: topUserProdIds },
          },
          select: { productId: true },
          take: 20,
        });
        peerItems.forEach((p) => coOccurringProductIds.add(p.productId));
      }
    }

    // Score each candidate advertisement
    const scoredAds = activeAds.map((ad) => {
      const price = Number(ad.price);
      const prevPrice = ad.previousPrice ? Number(ad.previousPrice) : price;
      const discountPct = prevPrice > price ? ((prevPrice - price) / prevPrice) * 100 : 0;
      const trust = ad.vendorProfile?.ratingAverage ? Number(ad.vendorProfile.ratingAverage) : 4.5;
      const popularityScore =
        Math.min(1, (ad.viewCount + ad.inquiryCount * 3) / 50) * 0.5 +
        (trust / 5) * 0.3 +
        Math.min(1, discountPct / 30) * 0.2;

      if (isColdStart) {
        const reasons: string[] = [];
        if (discountPct >= 5) reasons.push(`${Math.round(discountPct)}% price discount`);
        if (ad.shop?.isGoldVerified) reasons.push('Gold Verified Stall');
        if (ad.viewCount > 0) reasons.push('Trending in local markets');
        if (reasons.length === 0) reasons.push('Verified active listing');

        return {
          ad,
          score: popularityScore + (ad.isPromoted ? 0.15 : 0),
          discountPct,
          reasons,
        };
      }

      // Personalized Multi-Factor ML Score
      const catScore = (catW[ad.product.categoryId] || 0) / maxCat;
      const prodScore = (prodW[ad.productId] || 0) / maxProd;
      const mktScore = (mktW[ad.marketId] || 0) / maxMkt;
      const vendScore = (vendW[ad.vendorProfileId] || 0) / maxVend;
      const collabBoost = coOccurringProductIds.has(ad.productId) ? 0.65 : 0;

      const adTokens = tokenize(`${ad.title} ${ad.product.name} ${ad.product.category.name}`);
      let kwScore = 0;
      for (const t of adTokens) {
        if (kwW[t]) kwScore = Math.max(kwScore, kwW[t] / maxKw);
      }

      const personalScore =
        catScore * 0.3 +
        Math.max(prodScore, collabBoost) * 0.25 +
        kwScore * 0.2 +
        (mktScore * 0.5 + vendScore * 0.5) * 0.15 +
        popularityScore * 0.1;

      const reasons: string[] = [];
      if (catScore > 0.25) reasons.push(`Matches your interest in ${ad.product.category.name}`);
      if (prodScore > 0.2) reasons.push(`Based on your ${ad.product.name} activity`);
      else if (collabBoost > 0) reasons.push('Frequently paired by similar buyers');
      if (kwScore > 0.2) reasons.push('Matches your recent searches');
      if (mktScore > 0.25) reasons.push(`In your preferred market (${ad.shop.market.name})`);
      if (discountPct >= 5) reasons.push(`${Math.round(discountPct)}% savings`);
      if (reasons.length === 0) reasons.push('Popular in verified markets');

      return {
        ad,
        score: personalScore,
        discountPct,
        reasons,
      };
    });

    // Sort descending & apply category diversity pass (avoid monotonous feed)
    scoredAds.sort((a, b) => b.score - a.score);
    const diversified: typeof scoredAds = [];
    const seenCatCounts = new Map<string, number>();

    for (const item of scoredAds) {
      const cid = item.ad.product.categoryId;
      const count = seenCatCounts.get(cid) || 0;
      if (count < 2 || diversified.length >= limit) {
        diversified.push(item);
        seenCatCounts.set(cid, count + 1);
      }
      if (diversified.length >= limit) break;
    }

    // Fill remaining slots if diversity cap left room
    if (diversified.length < limit) {
      const usedIds = new Set(diversified.map((d) => d.ad.id));
      for (const item of scoredAds) {
        if (!usedIds.has(item.ad.id)) {
          diversified.push(item);
          if (diversified.length >= limit) break;
        }
      }
    }

    // Recommended Suppliers (real VendorProfiles ranked by interest + verification/rating)
    const vendors = await this.prisma.vendorProfile.findMany({
      where: { verificationStatus: 'VERIFIED' },
      include: {
        shops: { include: { market: true }, take: 1 },
        _count: { select: { advertisements: true, reviews: true } },
      },
      orderBy: [{ ratingAverage: 'desc' }, { totalReviews: 'desc' }],
      take: 15,
    });

    const recommendedSuppliers = vendors
      .map((v) => {
        const vScore = isColdStart ? 0 : (vendW[v.id] || 0) / maxVend;
        const mktId = v.shops[0]?.marketId;
        const mScore = !isColdStart && mktId ? (mktW[mktId] || 0) / maxMkt : 0;
        const rating = v.ratingAverage ? Number(v.ratingAverage) : 4.5;
        return {
          id: v.id,
          userId: v.userId,
          businessName: v.businessName,
          ratingAverage: rating,
          totalReviews: v.totalReviews,
          activeAdsCount: v._count.advertisements,
          marketName: v.shops[0]?.market?.name || 'Regional Hub',
          city: v.shops[0]?.market?.city || 'Ethiopia',
          isGoldVerified: v.shops[0]?.isGoldVerified || false,
          score: rating / 5 + vScore * 0.8 + mScore * 0.4,
          reason:
            vScore > 0.2
              ? 'Supplier you interacted with'
              : mScore > 0.2
              ? `Verified supplier in ${v.shops[0]?.market?.name}`
              : 'Top-rated verified supplier',
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    // Market Opportunities (real discounted listings & high-demand items)
    const marketOpportunities = scoredAds
      .filter((s) => s.discountPct > 0 || s.ad.isPromoted)
      .slice(0, 4)
      .map((s) => ({
        id: s.ad.id,
        productId: s.ad.productId,
        title: s.ad.title,
        productName: s.ad.product.name,
        price: Number(s.ad.price),
        previousPrice: s.ad.previousPrice ? Number(s.ad.previousPrice) : null,
        discountPercent: Math.round(s.discountPct),
        marketName: s.ad.shop.market.name,
        marketSlug: s.ad.shop.market.slug,
        vendorName: s.ad.vendorProfile.businessName,
      }));

    return {
      isPersonalized: !isColdStart,
      personalizationEnabled,
      isColdStart,
      strategyLabel: !personalizationEnabled
        ? 'Personalization Paused — Showing Popular Verified Listings'
        : isColdStart
        ? 'Trending Across Verified MarketLens ET Markets'
        : 'AI-Personalized For Your Interests & Activity',
      recommendedProducts: diversified.map((d) => ({
        id: d.ad.id,
        productId: d.ad.productId,
        vendorUserId: d.ad.vendorProfile.userId,
        title: d.ad.title,
        price: Number(d.ad.price),
        previousPrice: d.ad.previousPrice ? Number(d.ad.previousPrice) : null,
        productName: d.ad.product.name,
        categoryId: d.ad.product.categoryId,
        categoryName: d.ad.product.category.name,
        unit: d.ad.product.canonicalUnit?.symbol || 'kg',
        marketId: d.ad.marketId,
        marketName: d.ad.shop.market.name,
        marketSlug: d.ad.shop.market.slug,
        cityName: d.ad.shop.market.city,
        vendorName: d.ad.vendorProfile.businessName,
        isGoldVerified: d.ad.shop.isGoldVerified,
        trustScore: d.ad.vendorProfile.ratingAverage
          ? Number(d.ad.vendorProfile.ratingAverage)
          : 4.8,
        matchScore: Math.min(99, Math.round(d.score * 100)),
        reasons: d.reasons,
      })),
      recommendedSuppliers,
      marketOpportunities,
    };
  }

  /**
   * Backward-compatible flat array endpoint used by existing homepage callers.
   */
  async getLegacyCompatibleRecommendations(userId?: string) {
    const res = await this.getForYouRecommendations(userId, 6);
    return res.recommendedProducts;
  }

  async getPersonalizationProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { personalizationEnabled: true },
    });
    const profile = await this.prisma.userInterestProfile.findUnique({
      where: { userId },
    });

    const catW = (profile?.categoryWeights as Record<string, number>) || {};
    const mktW = (profile?.marketWeights as Record<string, number>) || {};
    const kwW = (profile?.searchKeywords as Record<string, number>) || {};

    const topCatIds = Object.entries(catW)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id]) => id);
    const topMktIds = Object.entries(mktW)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id]) => id);

    const [categories, markets] = await Promise.all([
      topCatIds.length
        ? this.prisma.productCategory.findMany({
            where: { id: { in: topCatIds } },
            select: { id: true, name: true },
          })
        : Promise.resolve([]),
      topMktIds.length
        ? this.prisma.market.findMany({
            where: { id: { in: topMktIds } },
            select: { id: true, name: true, city: true },
          })
        : Promise.resolve([]),
    ]);

    return {
      personalizationEnabled: user?.personalizationEnabled ?? true,
      totalInteractions: profile?.totalInteractions || 0,
      lastResetAt: profile?.lastResetAt || null,
      topCategories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        affinity: Number((catW[c.id] || 0).toFixed(2)),
      })),
      topMarkets: markets.map((m) => ({
        id: m.id,
        name: m.name,
        city: m.city,
        affinity: Number((mktW[m.id] || 0).toFixed(2)),
      })),
      topKeywords: Object.entries(kwW)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([keyword, score]) => ({ keyword, score: Number(score.toFixed(2)) })),
    };
  }

  async setPersonalizationPrivacy(userId: string, enabled: boolean) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { personalizationEnabled: enabled },
    });
    return { personalizationEnabled: enabled };
  }

  async resetRecommendationHistory(userId: string) {
    await this.prisma.$transaction(async (tx) => {
      await tx.userBehaviorEvent.deleteMany({ where: { userId } });
      await tx.userInterestProfile.upsert({
        where: { userId },
        create: {
          userId,
          categoryWeights: {},
          productWeights: {},
          marketWeights: {},
          vendorWeights: {},
          searchKeywords: {},
          totalInteractions: 0,
          lastResetAt: new Date(),
        },
        update: {
          categoryWeights: {},
          productWeights: {},
          marketWeights: {},
          vendorWeights: {},
          searchKeywords: {},
          totalInteractions: 0,
          lastResetAt: new Date(),
        },
      });
    });

    await this.auditService.logAction({
      actorId: userId,
      action: 'RECOMMENDATION_HISTORY_RESET',
      entityType: 'USER_INTEREST_PROFILE',
      entityId: userId,
    });

    return { success: true, message: 'Your recommendation history and interest profile have been reset.' };
  }
}

@ApiTags('AI Recommendations & Personalization')
@Controller('recommendations')
export class RecommendationController {
  constructor(
    private readonly recommendationService: RecommendationService,
    private readonly jwtService: JwtService,
  ) {}

  private extractOptionalUserId(req: Request): string | undefined {
    try {
      const cookieToken =
        req.cookies?.['marketlens_token'] || req.cookies?.['__Host-marketlens_session'];
      const authHeader = req.headers?.authorization;
      const bearerToken =
        typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
          ? authHeader.slice(7).trim()
          : null;
      const token = cookieToken || bearerToken;
      if (!token) return undefined;
      const decoded: any = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'dev_ephemeral_jwt_secret_marketlens_et_32chars',
      });
      return decoded?.sub;
    } catch {
      return undefined;
    }
  }

  @Public()
  @Get('for-you')
  @ApiOperation({ summary: 'Get AI-personalized For You feed (with cold-start trending fallback)' })
  async getForYou(@Req() req: Request, @Query('limit') limit?: number) {
    const userId = this.extractOptionalUserId(req);
    return this.recommendationService.getForYouRecommendations(
      userId,
      limit ? Math.min(Number(limit), 20) : 8,
    );
  }

  @Public()
  @Post('track')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({ summary: 'Track user search, view, click, favorite, or purchase intention' })
  async trackEvent(@Req() req: Request, @Body() dto: TrackBehaviorDto) {
    const userId = this.extractOptionalUserId(req);
    return this.recommendationService.trackBehavior(userId, dto);
  }

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'View transparent learned interest profile and privacy controls' })
  async getProfile(@CurrentUser('id') userId: string) {
    return this.recommendationService.getPersonalizationProfile(userId);
  }

  @Patch('privacy')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enable or pause personalized recommendation tracking' })
  async setPrivacy(
    @CurrentUser('id') userId: string,
    @Body('personalizationEnabled') enabled: boolean,
  ) {
    return this.recommendationService.setPersonalizationPrivacy(userId, Boolean(enabled));
  }

  @Delete('history')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reset user recommendation history and learned interest profile' })
  async resetHistory(@CurrentUser('id') userId: string) {
    return this.recommendationService.resetRecommendationHistory(userId);
  }
}

@Global()
@Module({
  controllers: [RecommendationController],
  providers: [RecommendationService, PrismaService, JwtService],
  exports: [RecommendationService],
})
export class RecommendationsModule {}
