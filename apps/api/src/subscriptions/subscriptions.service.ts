import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ChapaService } from '../payment/chapa.service';
import { CheckoutDto } from './dto/checkout.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { SubscriptionStatus, PaymentStatus } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly chapaService: ChapaService,
  ) { }

  /**
   * Creates a pending subscription & initiates Chapa hosted checkout.
   */
  async createCheckoutSession(userId: string, dto: CheckoutDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // 1. Resolve Plan
    let plan = null;
    if (dto.planId) {
      plan = await this.prisma.subscriptionPlan.findUnique({
        where: { id: dto.planId },
      });
    }

    if (!plan) {
      plan = await this.prisma.subscriptionPlan.findFirst({
        where: { isActive: true },
        orderBy: { price: 'asc' },
      });
    }

    if (!plan) {
      // Create fallback standard 200 ETB plan
      plan = await this.prisma.subscriptionPlan.create({
        data: {
          id: 'plan-premium-monthly',
          name: 'MarketLens ET Premium Access',
          price: 200.0,
          currency: 'ETB',
          durationDays: 30,
          isActive: true,
        },
      });
    }

    // 2. Generate unique merchant reference
    const merchantReference = `ml-sub-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const returnUrl = `${frontendUrl}/payment/processing?tx_ref=${merchantReference}`;

    const names = (user.displayName || 'MarketLens Subscriber').trim().split(' ');
    const firstName = names[0] || 'Subscriber';
    const lastName = names.slice(1).join(' ') || 'User';

    // 3. Atomically create pending Subscription & Payment record
    const { subscription, payment } = await this.prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.create({
        data: {
          userId: user.id,
          planId: plan.id,
          status: SubscriptionStatus.PENDING,
          amount: plan.price,
          currency: plan.currency,
        },
      });

      const pay = await tx.payment.create({
        data: {
          userId: user.id,
          subscriptionId: sub.id,
          merchantReference,
          amount: plan.price,
          currency: plan.currency,
          status: PaymentStatus.PENDING,
        },
      });

      return { subscription: sub, payment: pay };
    });

    // 4. Initialize transaction with Chapa
    const chapaRes = await this.chapaService.initializePayment({
      amount: Number(plan.price),
      currency: plan.currency,
      email: user.email,
      firstName,
      lastName,
      txRef: merchantReference,
      returnUrl,
      customization: {
        title: `MarketLens ET: ${plan.name}`,
        description: `Unlock real-time Ethiopian market price reports & complete analytics (${plan.durationDays} days access)`,
      },
    });

    await this.auditService.logAction({
      actorId: user.id,
      action: 'SUBSCRIPTION_CHECKOUT_INITIATED',
      entityType: 'SUBSCRIPTION',
      entityId: subscription.id,
      metadata: {
        planId: plan.id,
        amount: plan.price,
        merchantReference,
      },
    });

    return {
      checkoutUrl: chapaRes.checkoutUrl,
      merchantReference,
      amount: Number(plan.price),
      currency: plan.currency,
      planName: plan.name,
      durationDays: plan.durationDays,
    };
  }

  /**
   * Retrieves the current user's active subscription status and payment history.
   */
  async getMySubscription(userId: string) {
    const now = new Date();

    // Look for currently active, unexpired subscription
    const activeSub = await this.prisma.subscription.findFirst({
      where: {
        userId,
        status: SubscriptionStatus.ACTIVE,
        expiresAt: { gt: now },
      },
      include: {
        plan: true,
      },
      orderBy: { expiresAt: 'desc' },
    });

    // Also look for latest subscription if none active
    const latestSub = activeSub || (await this.prisma.subscription.findFirst({
      where: { userId },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    }));

    // Auto-expire subscription in DB if status is ACTIVE but expiresAt <= now
    if (latestSub && latestSub.status === SubscriptionStatus.ACTIVE && latestSub.expiresAt && latestSub.expiresAt <= now) {
      await this.prisma.subscription.update({
        where: { id: latestSub.id },
        data: { status: SubscriptionStatus.EXPIRED },
      });
      latestSub.status = SubscriptionStatus.EXPIRED;
    }

    const hasActiveSubscription = !!activeSub;
    let daysRemaining = 0;
    if (activeSub?.expiresAt) {
      const diffMs = activeSub.expiresAt.getTime() - now.getTime();
      daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    }

    // Payment history
    const payments = await this.prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return {
      hasActiveSubscription,
      subscription: latestSub
        ? {
          id: latestSub.id,
          status: latestSub.status,
          amount: Number(latestSub.amount),
          currency: latestSub.currency,
          startedAt: latestSub.startedAt,
          expiresAt: latestSub.expiresAt,
          daysRemaining,
          plan: latestSub.plan
            ? {
              id: latestSub.plan.id,
              name: latestSub.plan.name,
              price: Number(latestSub.plan.price),
              currency: latestSub.plan.currency,
              durationDays: latestSub.plan.durationDays,
            }
            : null,
        }
        : null,
      payments: payments.map((p) => ({
        id: p.id,
        merchantReference: p.merchantReference,
        chapaReference: p.chapaReference,
        amount: Number(p.amount),
        currency: p.currency,
        paymentMethod: p.paymentMethod || 'Chapa Payment',
        status: p.status,
        verifiedAt: p.verifiedAt,
        createdAt: p.createdAt,
      })),
    };
  }

  /**
   * Retrieves active subscription plans.
   */
  async getPlans() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    });

    if (plans.length === 0) {
      // Seed default plan if none exists
      const defaultPlan = await this.prisma.subscriptionPlan.create({
        data: {
          id: 'plan-premium-monthly',
          name: 'MarketLens ET Premium Access',
          price: 200.0,
          currency: 'ETB',
          durationDays: 30,
          isActive: true,
        },
      });
      return [defaultPlan];
    }

    return plans.map((p) => ({
      ...p,
      price: Number(p.price),
    }));
  }

  /**
   * Admin: Summary metrics and subscription list.
   */
  async getAdminSubscriptions(options: {
    page?: number;
    limit?: number;
    status?: SubscriptionStatus;
    search?: string;
  }) {
    const now = new Date();
    const page = Math.max(1, Number(options.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(options.limit) || 20));
    const skip = (page - 1) * limit;

    // 1. Calculate Summary Metrics
    const [
      totalSubscribersGroup,
      activeSubscriptions,
      expiredSubscriptions,
      pendingPayments,
      successfulPayments,
      successfulPaymentsSum,
      plans,
    ] = await Promise.all([
      this.prisma.subscription.groupBy({
        by: ['userId'],
      }),
      this.prisma.subscription.count({
        where: {
          status: SubscriptionStatus.ACTIVE,
          expiresAt: { gt: now },
        },
      }),
      this.prisma.subscription.count({
        where: {
          OR: [
            { status: SubscriptionStatus.EXPIRED },
            { status: SubscriptionStatus.ACTIVE, expiresAt: { lte: now } },
          ],
        },
      }),
      this.prisma.payment.count({
        where: { status: PaymentStatus.PENDING },
      }),
      this.prisma.payment.count({
        where: { status: PaymentStatus.SUCCESS },
      }),
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCESS },
        _sum: { amount: true },
      }),
      this.prisma.subscriptionPlan.findMany({
        orderBy: { price: 'asc' },
      }),
    ]);

    // 2. Filter Subscriptions List
    const where: any = {};
    if (options.status) {
      where.status = options.status;
    }

    if (options.search) {
      const q = options.search.trim();
      where.user = {
        OR: [
          { email: { contains: q } },
          { displayName: { contains: q } },
        ],
      };
    }

    const [total, subscriptions] = await Promise.all([
      this.prisma.subscription.count({ where }),
      this.prisma.subscription.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              displayName: true,
              email: true,
              role: true,
            },
          },
          plan: true,
          payments: {
            orderBy: { createdAt: 'desc' },
            take: 3,
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      metrics: {
        totalSubscribers: totalSubscribersGroup.length,
        activeSubscriptions,
        expiredSubscriptions,
        pendingPayments,
        successfulPayments,
        totalRevenue: Number(successfulPaymentsSum._sum.amount || 0),
        currency: 'ETB',
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      subscriptions: subscriptions.map((s) => ({
        ...s,
        amount: Number(s.amount),
        plan: s.plan ? { ...s.plan, price: Number(s.plan.price) } : null,
      })),
      plans: plans.map((p) => ({ ...p, price: Number(p.price) })),
    };
  }

  /**
   * Admin: Update subscription status or expiry.
   */
  async adminUpdateSubscription(id: string, dto: UpdateSubscriptionDto, adminId: string) {
    const existing = await this.prisma.subscription.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Subscription ${id} not found`);
    }

    const data: any = {};
    if (dto.status) data.status = dto.status;
    if (dto.expiresAt) data.expiresAt = new Date(dto.expiresAt);

    const updated = await this.prisma.subscription.update({
      where: { id },
      data,
      include: {
        user: { select: { id: true, displayName: true, email: true } },
        plan: true,
      },
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_SUBSCRIPTION_UPDATE',
      entityType: 'SUBSCRIPTION',
      entityId: id,
      metadata: { changes: dto, previousStatus: existing.status },
    });

    return updated;
  }

  /**
   * Admin: Update subscription plan configuration (price, duration, active status).
   */
  async adminUpdatePlan(id: string, dto: UpdatePlanDto, adminId: string) {
    const existing = await this.prisma.subscriptionPlan.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Plan ${id} not found`);
    }

    const data: any = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.durationDays !== undefined) data.durationDays = dto.durationDays;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    const updated = await this.prisma.subscriptionPlan.update({
      where: { id },
      data,
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_SUBSCRIPTION_PLAN_UPDATE',
      entityType: 'SUBSCRIPTION_PLAN',
      entityId: id,
      metadata: { previous: existing, updated: dto },
    });

    return {
      ...updated,
      price: Number(updated.price),
    };
  }

  /**
   * Admin: Create a new subscription plan with custom price and duration.
   */
  async adminCreatePlan(
    dto: { name: string; price: number; durationDays: number; currency?: string },
    adminId: string,
  ) {
    const created = await this.prisma.subscriptionPlan.create({
      data: {
        name: dto.name,
        price: dto.price,
        durationDays: dto.durationDays,
        currency: dto.currency || 'ETB',
        isActive: true,
      },
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_SUBSCRIPTION_PLAN_CREATE',
      entityType: 'SUBSCRIPTION_PLAN',
      entityId: created.id,
      metadata: { plan: created },
    });

    return {
      ...created,
      price: Number(created.price),
    };
  }
}

