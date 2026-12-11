import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ReportStatus } from '@prisma/client';
import { calculateMedian } from '@marketlens/shared';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPriceHistory(params: {
    productId: string;
    marketId?: string;
    days?: number;
  }) {
    if (!params.productId) {
      throw new BadRequestException('productId is required');
    }

    const product = await this.prisma.product.findUnique({
      where: { id: params.productId },
      include: { canonicalUnit: true },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const days = params.days && params.days > 0 ? params.days : 30;
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const where: any = {
      productId: params.productId,
      status: ReportStatus.APPROVED,
      normalizedPrice: { not: null },
      observationDate: { gte: cutoffDate },
    };

    if (params.marketId) {
      where.marketId = params.marketId;
    }

    const observations = await this.prisma.priceReport.findMany({
      where,
      include: {
        market: { select: { id: true, name: true, city: true } },
        originalUnit: { select: { id: true, name: true, symbol: true } },
      },
      orderBy: { observationDate: 'asc' },
    });

    // Group observations by date (YYYY-MM-DD)
    const dateMap = new Map<string, typeof observations>();
    for (const obs of observations) {
      const dateKey = obs.observationDate.toISOString().slice(0, 10);
      const group = dateMap.get(dateKey) || [];
      group.push(obs);
      dateMap.set(dateKey, group);
    }

    const timeline: Array<{
      date: string;
      medianPrice: number;
      minPrice: number;
      maxPrice: number;
      sampleCount: number;
      marketBreakdown: Array<{
        marketId: string;
        marketName: string;
        price: number;
      }>;
    }> = [];

    for (const [date, obsList] of dateMap.entries()) {
      const prices = obsList.map((o) => Number(o.normalizedPrice));
      timeline.push({
        date,
        medianPrice: calculateMedian(prices),
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
        sampleCount: prices.length,
        marketBreakdown: obsList.map((o) => ({
          marketId: o.marketId,
          marketName: o.market.name,
          price: Number(o.normalizedPrice),
        })),
      });
    }

    return {
      product: {
        id: product.id,
        name: product.name,
        canonicalUnit: product.canonicalUnit,
      },
      timeRangeDays: days,
      totalObservations: observations.length,
      timeline,
      rawObservations: observations.map((o) => ({
        id: o.id,
        date: o.observationDate.toISOString().slice(0, 10),
        marketName: o.market.name,
        originalPrice: Number(o.originalPrice),
        originalUnitSymbol: o.originalUnit.symbol,
        normalizedPrice: Number(o.normalizedPrice),
        quantity: Number(o.quantity),
      })),
    };
  }

  async getPlatformSummary() {
    const [
      totalReports,
      approvedReports,
      pendingReports,
      rejectedReports,
      correctionReports,
      activeMarkets,
      trackedProducts,
      registeredContributors,
    ] = await Promise.all([
      this.prisma.priceReport.count({ where: { isDeleted: false } }),
      this.prisma.priceReport.count({ where: { status: ReportStatus.APPROVED, isDeleted: false } }),
      this.prisma.priceReport.count({ where: { status: ReportStatus.PENDING, isDeleted: false } }),
      this.prisma.priceReport.count({ where: { status: ReportStatus.REJECTED, isDeleted: false } }),
      this.prisma.priceReport.count({ where: { status: ReportStatus.NEEDS_CORRECTION, isDeleted: false } }),
      this.prisma.market.count({ where: { isActive: true } }),
      this.prisma.product.count({ where: { isActive: true } }),
      this.prisma.user.count({ where: { accountStatus: 'ACTIVE' } }),
    ]);

    return {
      totalReports,
      approvedReports,
      pendingReports,
      rejectedReports,
      correctionReports,
      activeMarkets,
      trackedProducts,
      registeredContributors,
      lastUpdated: new Date().toISOString(),
    };
  }
}
