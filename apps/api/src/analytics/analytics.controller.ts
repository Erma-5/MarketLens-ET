import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Public()
  @Get('price-history')
  @ApiOperation({ summary: 'Get historical price trend points for a product' })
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
