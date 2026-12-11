import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ComparisonsService } from './comparisons.service';
import { RequireSubscription } from '../common/decorators/require-subscription.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UseGuards } from '@nestjs/common';
import { SubscriptionGuard } from '../common/guards/subscription.guard';



@ApiTags('Price Comparisons')
@Controller('comparisons')
export class ComparisonsController {
  constructor(private readonly comparisonsService: ComparisonsService) {}

  @RequireSubscription()
  @UseGuards(SubscriptionGuard)
  @Get('prices')
  @ApiOperation({ summary: 'Compare market prices for a given product with median and variance' })
  @ApiQuery({ name: 'productId', required: true, type: String })
  @ApiQuery({ name: 'marketIds', required: false, type: String, description: 'Comma-separated market IDs' })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  async comparePrices(
    @Query('productId') productId: string,
    @Query('marketIds') marketIds?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const marketIdList = marketIds ? marketIds.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
    return this.comparisonsService.comparePrices({
      productId,
      marketIds: marketIdList,
      startDate,
      endDate,
    });
  }
}
