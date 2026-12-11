import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { RequireSubscription } from '../common/decorators/require-subscription.decorator';
import { Public } from '../common/decorators/public.decorator';

import { UseGuards } from '@nestjs/common';
import { SubscriptionGuard } from '../common/guards/subscription.guard';

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @RequireSubscription()
  @UseGuards(SubscriptionGuard)
  @Get('price-history')
  @ApiOperation({ summary: 'Get historical price trend points for a product (protected)' })
  @ApiQuery({ name: 'productId', required: true, type: String })
  @ApiQuery({ name: 'marketId', required: false, type: String })
  @ApiQuery({ name: 'days', required: false, type: Number })
  async getPriceHistory(
    @Query('productId') productId: string,
    @Query('marketId') marketId?: string,
    @Query('days') days?: number,
  ) {
    return this.analyticsService.getPriceHistory({
      productId,
      marketId,
      days: days ? Number(days) : undefined,
    });
  }

  @Public()
  @Get('summary')
  @ApiOperation({ summary: 'Get overall platform intelligence summary statistics' })
  async getSummary() {
    return this.analyticsService.getPlatformSummary();
  }
}
