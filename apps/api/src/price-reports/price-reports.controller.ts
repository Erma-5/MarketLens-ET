import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { PriceReportsService } from './price-reports.service';
import { CreatePriceReportDto } from './dto/create-price-report.dto';
import { UpdatePriceReportDto } from './dto/update-price-report.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Price Reports')
@Controller()
export class PriceReportsController {
  constructor(private readonly priceReportsService: PriceReportsService) {}

  @Post('price-reports')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit an observed market price report' })
  async create(
    @CurrentUser('id') contributorId: string,
    @Body() dto: CreatePriceReportDto,
  ) {
    return this.priceReportsService.create(contributorId, dto);
  }

  @Public()
  @Get('price-reports')
  @ApiOperation({ summary: 'List approved price reports (public data)' })
  @ApiQuery({ name: 'productId', required: false, type: String })
  @ApiQuery({ name: 'marketId', required: false, type: String })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getApprovedReports(
    @Query('productId') productId?: string,
    @Query('marketId') marketId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.priceReportsService.findAllApproved({
      productId,
      marketId,
      startDate,
      endDate,
      page,
      limit,
    });
  }

  @Get('users/me/price-reports')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user submitted price reports with moderation status' })
  async getMyReports(@CurrentUser('id') contributorId: string) {
    return this.priceReportsService.findUserReports(contributorId);
  }

  @Public()
  @Get('price-reports/:id')
  @ApiOperation({ summary: 'Get single price report by ID' })
  async getOne(@Param('id') id: string, @CurrentUser() user?: any) {
    return this.priceReportsService.findOne(id, user);
  }

  @Patch('price-reports/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a pending or correction-requested price report' })
  async updateReport(
    @Param('id') id: string,
    @CurrentUser('id') contributorId: string,
    @Body() dto: UpdatePriceReportDto,
  ) {
    return this.priceReportsService.updateReport(id, contributorId, dto);
  }
}
