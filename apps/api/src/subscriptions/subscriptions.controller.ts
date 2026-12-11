

import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SubscriptionsService } from './subscriptions.service';
import { CheckoutDto } from './dto/checkout.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { CreatePlanDto } from './dto/create-plan.dto';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role, SubscriptionStatus } from '@prisma/client';

@ApiTags('Subscriptions')
@Controller()
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) { }

  @Public()
  @Get('subscriptions/plans')
  @ApiOperation({ summary: 'List active subscription plans and pricing' })
  async getPlans() {
    return this.subscriptionsService.getPlans();
  }

  @Public()
  @Get('subscription-plans')
  @ApiOperation({ summary: 'List active subscription plans and pricing (alias)' })
  async getSubscriptionPlansAlias() {
    return this.subscriptionsService.getPlans();
  }

  @Post('subscriptions/checkout')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a pending subscription and initialize Chapa hosted checkout' })
  async createCheckoutSession(
    @CurrentUser('id') userId: string,
    @Body() dto: CheckoutDto,
  ) {
    return this.subscriptionsService.createCheckoutSession(userId, dto);
  }

  @Get('subscriptions/me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user active subscription status and payment history' })
  async getMySubscription(@CurrentUser('id') userId: string) {
    return this.subscriptionsService.getMySubscription(userId);
  }

  // --- Administrator Endpoints ---

  @Roles(Role.ADMIN)
  @Get('admin/subscriptions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Get subscription metrics, transaction history, and subscribers' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: SubscriptionStatus })
  @ApiQuery({ name: 'search', required: false, type: String })
  async getAdminSubscriptions(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: SubscriptionStatus,
    @Query('search') search?: string,
  ) {
    return this.subscriptionsService.getAdminSubscriptions({
      page,
      limit,
      status,
      search,
    });
  }

  @Roles(Role.ADMIN)
  @Patch('admin/subscriptions/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Modify subscription status or expiry date' })
  async adminUpdateSubscription(
    @Param('id') id: string,
    @Body() dto: UpdateSubscriptionDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.subscriptionsService.adminUpdateSubscription(id, dto, adminId);
  }

  @Roles(Role.ADMIN)
  @Post('admin/subscription-plans')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Create a new subscription plan' })
  async adminCreatePlan(
    @Body() dto: CreatePlanDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.subscriptionsService.adminCreatePlan(dto, adminId);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/subscription-plans/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Configure subscription plan price, duration, and status' })
  async adminUpdatePlan(
    @Param('id') id: string,
    @Body() dto: UpdatePlanDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.subscriptionsService.adminUpdatePlan(id, dto, adminId);
  }
}

