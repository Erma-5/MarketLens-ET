import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { MarketsService } from './markets.service';
import { Public } from '../common/decorators/public.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateMarketDto } from './dto/create-market.dto';

@ApiTags('Markets')
@Controller('markets')
export class MarketsController {
  constructor(private readonly marketsService: MarketsService) { }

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
  @Get('hub/:slugOrId')
  @ApiOperation({ summary: 'Get dedicated market hub page summary' })
  async getMarketHub(@Param('slugOrId') slugOrId: string) {
    return this.marketsService.findBySlugOrId(slugOrId);
  }

  @Public()
  @Post('expansion-leads')
  @ApiOperation({ summary: 'Register vendor interest for new cities expansion' })
  async createExpansionLead(@Body() body: { city: string; vendorName: string; phoneNumber: string; category: string; notes?: string }) {
    return this.marketsService.createExpansionLead(body);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific market' })
  async getMarket(@Param('id') id: string) {
    return this.marketsService.findOne(id);
  }

  @Public()
  @Post()
  @ApiOperation({ summary: 'Suggest a new market location' })
  async createMarket(@Body() dto: CreateMarketDto) {
    return this.marketsService.create(dto);
  }
}
