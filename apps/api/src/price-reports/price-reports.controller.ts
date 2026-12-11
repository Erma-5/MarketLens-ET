import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PriceReportsService } from './price-reports.service';
import { CreatePriceReportDto } from './dto/create-price-report.dto';
import { UpdatePriceReportDto } from './dto/update-price-report.dto';
import { Public } from '../common/decorators/public.decorator';
import { RequireSubscription } from '../common/decorators/require-subscription.decorator';
import { SubscriptionGuard } from '../common/guards/subscription.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Price Reports')
@Controller()
export class PriceReportsController {
  constructor(private readonly priceReportsService: PriceReportsService) { }

  @Get('price-reports/submission-eligibility')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check contributor fee/subscription/first-time/admin-exempt eligibility' })
  async getSubmissionEligibility(@CurrentUser('id') userId: string) {
    return this.priceReportsService.getSubmissionEligibility(userId);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('price-reports/submission-fee')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit price report submission fee payment for verification' })
  async submitSubmissionFee(
    @CurrentUser('id') userId: string,
    @Body() body: { paymentMethod: string; transactionReference: string; notes?: string },
  ) {
    return this.priceReportsService.submitSubmissionFeePayment(userId, body);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } }) // max 10 submissions per minute per user/IP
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
  @Get('price-reports/preview')
  @ApiOperation({ summary: 'List public approved preview price reports (free limit of 6 items)' })
  @ApiQuery({ name: 'productId', required: false, type: String })
  @ApiQuery({ name: 'marketId', required: false, type: String })
  async getPublicPreview(
    @Query('productId') productId?: string,
    @Query('marketId') marketId?: string,
  ) {
    return this.priceReportsService.findPublicPreview({ productId, marketId });
  }

  @RequireSubscription()
  @UseGuards(SubscriptionGuard)
  @Get('price-reports')
  @ApiOperation({ summary: 'List approved price reports (protected data)' })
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

  @RequireSubscription()
  @UseGuards(SubscriptionGuard)
  @Get('price-reports/:id')
  @ApiOperation({ summary: 'Get single price report by ID (protected)' })
  async getOne(@Param('id') id: string, @CurrentUser() user?: any) {
    return this.priceReportsService.findOne(id, user);
  }

  @Patch('price-reports/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update or resubmit a price report' })
  async updateReport(
    @Param('id') id: string,
    @CurrentUser('id') contributorId: string,
    @Body() dto: UpdatePriceReportDto,
  ) {
    return this.priceReportsService.updateReport(id, contributorId, dto);
  }

  @Patch('price-reports/:id/active')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set Active or Inactive state on own price submission' })
  async setActiveState(
    @Param('id') id: string,
    @CurrentUser('id') contributorId: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.priceReportsService.setActiveState(id, contributorId, Boolean(isActive));
  }

  @Delete('price-reports/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete own price submission' })
  async deleteOwnReport(
    @Param('id') id: string,
    @CurrentUser('id') contributorId: string,
  ) {
    return this.priceReportsService.deleteOwnReport(id, contributorId);
  }
}
