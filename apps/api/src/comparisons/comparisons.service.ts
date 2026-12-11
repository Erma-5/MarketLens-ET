import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ReportStatus } from '@prisma/client';
import { calculateMedian, isSparseSample, isOutdatedObservation } from '@marketlens/shared';

@Injectable()
export class ComparisonsService {
  constructor(private readonly prisma: PrismaService) { }

  async comparePrices(params: {
    productId: string;
    marketIds?: string[];
    startDate?: string;
    endDate?: string;
  }) {
    if (!params.productId) {
      throw new BadRequestException('productId query parameter is required');
    }

    const product = await this.prisma.product.findUnique({
      where: { id: params.productId },
      include: { canonicalUnit: true },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID "${params.productId}" not found`);
    }

    const where: any = {
      productId: params.productId,
      status: ReportStatus.APPROVED,
      normalizedPrice: { not: null },
    };

    if (params.marketIds && params.marketIds.length > 0) {
      where.marketId = { in: params.marketIds };
    }

    if (params.startDate || params.endDate) {
      where.observationDate = {};
      if (params.startDate) where.observationDate.gte = new Date(params.startDate);
      if (params.endDate) where.observationDate.lte = new Date(params.endDate);
    }

    const reports = await this.prisma.priceReport.findMany({
      where,
      include: {
        market: true,
      },
      orderBy: { observationDate: 'desc' },
    });

    // Group reports by market
    const marketGroups = new Map<string, typeof reports>();
    for (const report of reports) {
      const list = marketGroups.get(report.marketId) || [];
      list.push(report);
      marketGroups.set(report.marketId, list);
    }

    const marketSummaries: Array<{
      marketId: string;
      marketName: string;
      marketSlug: string;
      city: string;
      region: string;
      reportCount: number;
      medianPrice: number;
      averagePrice: number;
      minPrice: number;
      maxPrice: number;
      latestObservationDate: string;
      isSparse: boolean;
      isOutdated: boolean;
      verificationStatus: 'VERIFIED' | 'LIMITED' | 'LOW_SAMPLE';
      statusExplanation: string;
    }> = [];

    const allNormalizedPrices: number[] = [];

    for (const [marketId, mReports] of marketGroups.entries()) {
      const prices = mReports.map((r) => Number(r.normalizedPrice));
      allNormalizedPrices.push(...prices);

      const medianPrice = calculateMedian(prices);
      const averagePrice = prices.length
        ? Number((prices.reduce((sum, p) => sum + p, 0) / prices.length).toFixed(2))
        : 0;
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      const latestReport = mReports[0]; // sorted desc
      const latestDateStr = latestReport.observationDate.toISOString();
      const sparse = isSparseSample(mReports.length);
      const outdated = isOutdatedObservation(latestReport.observationDate);

      let verificationStatus: 'VERIFIED' | 'LIMITED' | 'LOW_SAMPLE' = 'VERIFIED';
      let statusExplanation = 'High statistical reliability: 5+ approved price observations within the past 14 days.';
      if (mReports.length === 1 || outdated) {
        verificationStatus = 'LOW_SAMPLE';
        statusExplanation = outdated
          ? 'Observation is older than 14 days; market rates may have shifted.'
          : 'Only 1 approved observation recorded for this product in this market. Treat with caution.';
      } else if (sparse) {
        verificationStatus = 'LIMITED';
        statusExplanation = 'Moderate sample (2-4 observations). Provides a directional estimate.';
      }

      marketSummaries.push({
        marketId,
        marketName: latestReport.market.name,
        marketSlug: latestReport.market.slug,
        city: latestReport.market.city,
        region: latestReport.market.region,
        reportCount: mReports.length,
        medianPrice,
        averagePrice,
        minPrice,
        maxPrice,
        latestObservationDate: latestDateStr,
        isSparse: sparse,
        isOutdated: outdated,
        verificationStatus,
        statusExplanation,
      });
    }

    // Sort market summaries by median price ascending
    marketSummaries.sort((a, b) => a.medianPrice - b.medianPrice);

    const overallMedian = calculateMedian(allNormalizedPrices);
    const overallMin = allNormalizedPrices.length ? Math.min(...allNormalizedPrices) : 0;
    const overallMax = allNormalizedPrices.length ? Math.max(...allNormalizedPrices) : 0;

    // Requirement 9: Market Price Summary with highest and lowest prices alongside their market names
    const lowestMarket = marketSummaries.length > 0 ? marketSummaries[0] : null;
    const highestMarket = marketSummaries.length > 0 ? marketSummaries[marketSummaries.length - 1] : null;

    return {
      productId: product.id,
      productName: product.name,
      canonicalUnit: {
        id: product.canonicalUnit.id,
        name: product.canonicalUnit.name,
        symbol: product.canonicalUnit.symbol,
      },
      markets: marketSummaries,
      overallMedian,
      overallMin,
      overallMax,
      totalObservations: allNormalizedPrices.length,
      marketPriceSummary: {
        lowestPrice: lowestMarket ? lowestMarket.medianPrice : null,
        lowestMarketName: lowestMarket ? lowestMarket.marketName : null,
        lowestMarketId: lowestMarket ? lowestMarket.marketId : null,
        lowestMarketSlug: lowestMarket ? lowestMarket.marketSlug : null,
        highestPrice: highestMarket ? highestMarket.medianPrice : null,
        highestMarketName: highestMarket ? highestMarket.marketName : null,
        highestMarketId: highestMarket ? highestMarket.marketId : null,
        highestMarketSlug: highestMarket ? highestMarket.marketSlug : null,
        priceSpread: lowestMarket && highestMarket ? Number((highestMarket.medianPrice - lowestMarket.medianPrice).toFixed(2)) : 0,
      },
    };
  }
}
