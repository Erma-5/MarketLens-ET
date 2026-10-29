import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { MarketsService } from './markets.service';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Markets')
@Controller('markets')
export class MarketsController {
  constructor(private readonly marketsService: MarketsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all active markets with approved report count' })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  async getMarkets(
    @Query('city') city?: string,
    @Query('search') search?: string,
  ) {
    return this.marketsService.findAll(city, search);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific market' })
  async getMarket(@Param('id') id: string) {
    return this.marketsService.findOne(id);
  }
}
