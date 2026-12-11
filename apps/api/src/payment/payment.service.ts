import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ChapaService } from './chapa.service';
import { EmailService } from '../email/email.service';
import { PaymentStatus, PaymentVerificationStatus, SubscriptionStatus, Role } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly chapaService: ChapaService,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Initialize a direct mobile money push payment (Chapa USSD Push flow)
   */
  async initializeDirectPayment(
    userId: string,
    dto: { amount?: number; phoneNumber: string; planId?: string },
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Determine target plan & amount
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

    const planAmount = plan ? Number(plan.price) : (dto.amount || 102.5);
    const formattedAmount = Number(planAmount.toFixed(2));
    const txRef = `ml-push-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const cleanPhone = dto.phoneNumber.trim();

    // 1. Create DB PaymentTransaction record
    const paymentTx = await this.prisma.paymentTransaction.create({
      data: {
        txRef,
        userId: user.id,
        planId: plan?.id || null,
        amount: formattedAmount,
        currency: 'ETB',
        phoneNumber: cleanPhone,
        status: PaymentStatus.PENDING,
      },
    });

    // 2. Also prepare standard Subscription and Payment models for backward compatibility
    if (plan) {
      const sub = await this.prisma.subscription.create({
        data: {
          userId: user.id,
          planId: plan.id,
          status: SubscriptionStatus.PENDING,
          amount: formattedAmount,
          currency: 'ETB',
        },
      });

      await this.prisma.payment.create({
        data: {
          userId: user.id,
          subscriptionId: sub.id,
          merchantReference: txRef,
          amount: formattedAmount,
          currency: 'ETB',
          paymentMethod: 'Chapa Direct Push',
          status: PaymentStatus.PENDING,
        },
      });
    }

    // 3. Trigger Chapa initialize API
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const callbackUrl = `${process.env.BACKEND_URL || 'http://localhost:4000/api/v1'}/webhooks/chapa`;
    const names = (user.displayName || 'MarketLens Subscriber').trim().split(' ');

    const chapaRes = await this.chapaService.initializePayment({
      amount: formattedAmount,
      currency: 'ETB',
      email: user.email,
      firstName: names[0] || 'Subscriber',
      lastName: names.slice(1).join(' ') || 'User',
      txRef,
      callbackUrl,
      returnUrl: `${frontendUrl}/payment/processing?tx_ref=${txRef}`,
      customization: {
        title: 'MarketLens ET Premium Upgrade',
        description: `Direct Mobile Money Push for ${formattedAmount} ETB`,
      },
    });

    await this.auditService.logAction({
      actorId: user.id,
      action: 'DIRECT_MOBILE_PUSH_INITIATED',
      entityType: 'PAYMENT_TRANSACTION',
      entityId: paymentTx.id,
      metadata: {
        txRef,
        amount: formattedAmount,
        phoneNumber: cleanPhone,
        planId: plan?.id,
      },
    });

    return {
      success: true,
      txRef,
      amount: formattedAmount,
      currency: 'ETB',
      phoneNumber: cleanPhone,
      status: PaymentStatus.PENDING,
      checkoutUrl: chapaRes.checkoutUrl,
    };
  }

  /**
   * Query status of a Direct Mobile Money PaymentTransaction by txRef
   */
  async getDirectPaymentStatus(txRef: string) {
    const paymentTx = await this.prisma.paymentTransaction.findUnique({
      where: { txRef },
    });

    if (!paymentTx) {
      throw new NotFoundException(`Payment transaction ${txRef} not found`);
    }

    // If still pending, attempt real-time verification with Chapa
    if (paymentTx.status === PaymentStatus.PENDING) {
      const verification = await this.chapaService.verifyPayment(txRef);
      if (verification && verification.isVerified) {
        // Activate transaction & user subscription
        await this.activateSuccessfulDirectPayment(txRef);
        return {
          txRef: paymentTx.txRef,
          status: PaymentStatus.SUCCESS,
          amount: Number(paymentTx.amount),
          currency: paymentTx.currency,
          phoneNumber: paymentTx.phoneNumber,
          createdAt: paymentTx.createdAt,
        };
      }
    }

    return {
      txRef: paymentTx.txRef,
      status: paymentTx.status,
      amount: Number(paymentTx.amount),
      currency: paymentTx.currency,
      phoneNumber: paymentTx.phoneNumber,
      createdAt: paymentTx.createdAt,
    };
  }

  /**
   * Helper to activate subscription upon successful Direct Push
   */
  async activateSuccessfulDirectPayment(txRef: string) {
    const paymentTx = await this.prisma.paymentTransaction.findUnique({
      where: { txRef },
    });
    if (!paymentTx || paymentTx.status === PaymentStatus.SUCCESS) {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.update({
        where: { txRef },
        data: { status: PaymentStatus.SUCCESS },
      });

      // Update linked payment if exists
      const payment = await tx.payment.findUnique({
        where: { merchantReference: txRef },
        include: { subscription: true },
      });

      if (payment) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.SUCCESS,
            verifiedAt: new Date(),
          },
        });

        if (payment.subscriptionId) {
          const now = new Date();
          const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
          await tx.subscription.update({
            where: { id: payment.subscriptionId },
            data: {
              status: SubscriptionStatus.ACTIVE,
              startedAt: now,
              expiresAt,
            },
          });
        }
      }
    });

    await this.auditService.logAction({
      actorId: paymentTx.userId,
      action: 'DIRECT_MOBILE_PUSH_SUCCESS',
      entityType: 'PAYMENT_TRANSACTION',
      entityId: paymentTx.id,
      metadata: { txRef, amount: paymentTx.amount },
    });

    const payer = await this.prisma.user.findUnique({
      where: { id: paymentTx.userId },
      select: { id: true, displayName: true, email: true },
    });
    if (payer?.email) {
      await this.emailService.sendTemplatedEmail({
        userId: payer.id,
        recipientEmail: payer.email,
        notificationType: 'PAYMENT_CONFIRMATION',
        subject: `Payment Confirmed (${paymentTx.amount} ${paymentTx.currency}) — MarketLens ET`,
        dedupKey: `pay-confirm:${txRef}`,
        template: {
          recipientName: payer.displayName,
          title: 'Payment Confirmation & Subscription Activated',
          bodyParagraphs: [
            'Your mobile money payment has been confirmed and your MarketLens ET subscription is now active.',
          ],
          highlightBox: [
            { label: 'Reference', value: txRef },
            { label: 'Amount', value: `${paymentTx.amount} ${paymentTx.currency}` },
          ],
          ctaLabel: 'Manage Subscription',
          ctaUrl: '/my-subscription',
        },
      });
    }
  }

  /**
   * Retrieves payment status and performs real-time verification with Chapa if still pending.
   */
  async getPaymentStatus(merchantReference: string, currentUser: { id: string; role: Role }) {
    const payment = await this.prisma.payment.findUnique({
      where: { merchantReference },
      include: {
        subscription: {
          include: {
            plan: true,
          },
        },
        user: {
          select: {
            id: true,
            displayName: true,
            email: true,
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException(`Payment record with reference "${merchantReference}" was not found`);
    }

    // Security: Only the payment owner or an Administrator can query status
    if (payment.userId !== currentUser.id && currentUser.role !== Role.ADMIN) {
      throw new ForbiddenException('You do not have permission to view this payment transaction');
    }

    // If payment is pending, query Chapa verification endpoint
    if (payment.status === PaymentStatus.PENDING) {
      const verification = await this.chapaService.verifyPayment(merchantReference);

      if (verification.isVerified) {
        // Enforce expected amount and currency verification
        const expectedAmount = Number(payment.amount);
        const receivedAmount = Number(verification.amount);

        if (Math.abs(expectedAmount - receivedAmount) > 0.01) {
          this.logger.error(
            `Amount mismatch for ${merchantReference}: expected ${expectedAmount}, received ${receivedAmount}`,
          );
          await this.prisma.payment.update({
            where: { id: payment.id },
            data: {
              status: PaymentStatus.FAILED,
              metadata: {
                reason: 'Amount mismatch',
                expectedAmount,
                receivedAmount,
              },
            },
          });
          throw new BadRequestException('Payment verification failed: transaction amount mismatch.');
        }

        // Activate payment and subscription atomically in a transaction
        const updated = await this.prisma.$transaction(async (tx) => {
          const updatedPayment = await tx.payment.update({
            where: { id: payment.id },
            data: {
              status: PaymentStatus.SUCCESS,
              verifiedAt: new Date(),
              paymentMethod: verification.paymentMethod || 'Chapa Hosted',
              chapaReference: verification.chapaReference,
              metadata: verification.raw ?? undefined,
            },
          });

          let updatedSub = null;
          if (payment.subscriptionId) {
            const planDurationDays = payment.subscription?.plan?.durationDays || 30;
            const now = new Date();
            const expiresAt = new Date(now.getTime() + planDurationDays * 24 * 60 * 60 * 1000);

            updatedSub = await tx.subscription.update({
              where: { id: payment.subscriptionId },
              data: {
                status: SubscriptionStatus.ACTIVE,
                startedAt: now,
                expiresAt,
              },
              include: { plan: true },
            });
          }

          return { payment: updatedPayment, subscription: updatedSub };
        });

        await this.auditService.logAction({
          actorId: payment.userId,
          action: 'PAYMENT_VERIFIED_SUCCESS',
          entityType: 'PAYMENT',
          entityId: payment.id,
          metadata: {
            merchantReference,
            chapaReference: verification.chapaReference,
            amount: payment.amount,
            currency: payment.currency,
          },
        });

        return {
          status: PaymentStatus.SUCCESS,
          merchantReference: updated.payment.merchantReference,
          chapaReference: updated.payment.chapaReference,
          amount: updated.payment.amount,
          currency: updated.payment.currency,
          paymentMethod: updated.payment.paymentMethod,
          verifiedAt: updated.payment.verifiedAt,
          subscription: updated.subscription,
        };
      }
    }

    return {
      status: payment.status,
      merchantReference: payment.merchantReference,
      chapaReference: payment.chapaReference,
      amount: payment.amount,
      currency: payment.currency,
      paymentMethod: payment.paymentMethod,
      verifiedAt: payment.verifiedAt,
      subscription: payment.subscription,
    };
  }

  /**
   * Secure Webhook processing from Chapa with HMAC signature validation and idempotency.
   */
  async processChapaWebhook(body: any, rawSignature: string) {
    this.logger.log(`Received Chapa webhook for tx_ref: ${body?.tx_ref}`);

    // Webhook authenticity check
    const isAuthentic = this.chapaService.verifyWebhookSignature(JSON.stringify(body), rawSignature);
    if (!isAuthentic && process.env.NODE_ENV === 'production') {
      this.logger.warn(`Rejected unauthorized webhook signature for tx_ref: ${body?.tx_ref}`);
      throw new ForbiddenException('Invalid webhook signature');
    }

    const txRef = body?.tx_ref;
    if (!txRef) {
      throw new BadRequestException('Missing tx_ref in webhook payload');
    }

    const payment = await this.prisma.payment.findUnique({
      where: { merchantReference: txRef },
      include: {
        subscription: {
          include: {
            plan: true,
          },
        },
      },
    });

    if (!payment) {
      this.logger.warn(`Webhook received for non-existent payment: ${txRef}`);
      return { status: 'ignored', reason: 'Transaction reference not found' };
    }

    // Idempotency: prevent duplicate subscription activation
    if (payment.status === PaymentStatus.SUCCESS) {
      this.logger.log(`Idempotent webhook: Payment ${txRef} is already processed as SUCCESS`);
      return { status: 'success', message: 'Payment already processed' };
    }

    const isSuccess = body.status === 'success' || body.event === 'charge.success';

    if (isSuccess) {
      const webhookAmount = parseFloat(body.amount);
      const expectedAmount = Number(payment.amount);

      if (Math.abs(expectedAmount - webhookAmount) > 0.01) {
        this.logger.error(`Webhook amount manipulation detected for ${txRef}`);
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.FAILED,
            metadata: { error: 'Webhook amount mismatch', expectedAmount, receivedAmount: webhookAmount },
          },
        });
        throw new BadRequestException('Amount mismatch in webhook');
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.SUCCESS,
            verifiedAt: new Date(),
            paymentMethod: body.method || payment.paymentMethod || 'Chapa Webhook',
            chapaReference: body.reference || body.id,
            metadata: body,
          },
        });

        if (payment.subscriptionId) {
          const planDurationDays = payment.subscription?.plan?.durationDays || 30;
          const now = new Date();
          const expiresAt = new Date(now.getTime() + planDurationDays * 24 * 60 * 60 * 1000);

          await tx.subscription.update({
            where: { id: payment.subscriptionId },
            data: {
              status: SubscriptionStatus.ACTIVE,
              startedAt: now,
              expiresAt,
            },
          });
        }
      });

      await this.auditService.logAction({
        actorId: payment.userId,
        action: 'WEBHOOK_PAYMENT_SUCCESS',
        entityType: 'PAYMENT',
        entityId: payment.id,
        metadata: {
          txRef,
          amount: payment.amount,
        },
      });

      return { status: 'success', message: 'Subscription successfully activated via webhook' };
    } else {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          metadata: body,
        },
      });
      return { status: 'failed', message: 'Payment marked as failed' };
    }
  }

  /**
   * Retrieves enabled payment methods dynamically, including Ethiopian manual instruction channels.
   */
  async getPaymentMethods() {
    const chapaMethods = await this.chapaService.getPaymentMethods();
    
    // Explicit manual verification accounts matching Ethiopian banking specs
    const manualAccounts = [
      {
        id: 'telebirr',
        name: 'Telebirr',
        accountName: 'MarketLens ET / Telebirr Merchant',
        accountNumber: '0964257718',
        instructions: 'Send money to Telebirr number 0964257718. Copy the transaction ID from the confirmation SMS and upload the receipt screenshot.',
        popular: true,
      },
      {
        id: 'cbe',
        name: 'Commercial Bank of Ethiopia (CBE)',
        accountName: 'MarketLens ET',
        accountNumber: '1000592682641',
        instructions: 'Transfer to CBE Account 1000592682641 via CBE Birr or Mobile Banking. Provide the FT / transaction reference number.',
        popular: true,
      },
      {
        id: 'abyssinia',
        name: 'Bank of Abyssinia',
        accountName: 'MarketLens ET',
        accountNumber: '163 730 502',
        instructions: 'Transfer to Bank of Abyssinia Account 163 730 502 via BoA Mobile Banking or branch deposit. Enter the transaction reference.',
      },
      {
        id: 'awash',
        name: 'Awash Bank',
        accountName: 'MarketLens ET',
        accountNumber: '013351442751200',
        instructions: 'Transfer to Awash Bank Account 013351442751200 via AwashBirr or Internet Banking. Enter the reference number.',
      },
      {
        id: 'dashen',
        name: 'Dashen Bank',
        accountName: 'MarketLens ET',
        accountNumber: '5052031955011',
        instructions: 'Transfer to Dashen Bank Account 5052031955011 via Amole or Dashen Mobile Banking. Enter the transaction reference.',
      },
    ];

    return {
      chapaMethods: Array.isArray(chapaMethods) ? chapaMethods : (chapaMethods as any)?.methods || [],
      manualAccounts,
    };
  }

  /**
   * Submit a manual payment verification request with transaction reference and optional receipt.
   */
  async submitManualPayment(
    userId: string,
    dto: {
      planId: string;
      paymentMethod: string;
      transactionReference: string;
      receiptUrl?: string;
      notes?: string;
    },
  ) {
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: dto.planId },
    });

    if (!plan || !plan.isActive) {
      throw new NotFoundException('Selected subscription plan not found or is currently inactive');
    }

    // Check if reference has already been submitted to prevent replay/duplicate fraud
    const existingRef = await this.prisma.payment.findUnique({
      where: { merchantReference: dto.transactionReference.trim() },
    });

    if (existingRef) {
      throw new BadRequestException(
        `Transaction reference "${dto.transactionReference}" has already been submitted. Please check your submission status in My Subscription.`,
      );
    }

    // Atomically create Pending Subscription and Pending Payment
    const result = await this.prisma.$transaction(async (tx) => {
      const subscription = await tx.subscription.create({
        data: {
          userId,
          planId: plan.id,
          status: SubscriptionStatus.PENDING,
          amount: plan.price,
          currency: plan.currency,
        },
      });

      const payment = await tx.payment.create({
        data: {
          userId,
          subscriptionId: subscription.id,
          merchantReference: dto.transactionReference.trim(),
          amount: plan.price,
          currency: plan.currency,
          paymentMethod: dto.paymentMethod,
          receiptUrl: dto.receiptUrl,
          notes: dto.notes,
          status: PaymentStatus.PENDING,
        },
      });

      return { subscription, payment };
    });

    await this.auditService.logAction({
      actorId: userId,
      action: 'SUBMIT_MANUAL_PAYMENT',
      entityType: 'PAYMENT',
      entityId: result.payment.id,
      metadata: {
        reference: dto.transactionReference,
        method: dto.paymentMethod,
        amount: plan.price,
      },
    });

    return {
      success: true,
      message:
        'Your payment has been submitted successfully. Your subscription will be activated after administrator verification.',
      paymentId: result.payment.id,
      reference: result.payment.merchantReference,
      status: result.payment.status,
    };
  }

  /**
   * Get current user payment submissions
   */
  async getMyPayments(userId: string) {
    return this.prisma.payment.findMany({
      where: { userId },
      include: {
        subscription: {
          include: {
            plan: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Admin: Get all payments with status/verification filters and full verification metrics
   */
  async getAdminPayments(query?: { page?: number; limit?: number; status?: PaymentStatus; search?: string }) {
    const page = Math.max(1, query?.page || 1);
    const limit = Math.min(100, Math.max(1, query?.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query?.status) {
      where.status = query.status;
    }
    if (query?.search) {
      const q = query.search.trim();
      where.OR = [
        { merchantReference: { contains: q } },
        { paymentMethod: { contains: q } },
        { user: { email: { contains: q } } },
        { user: { displayName: { contains: q } } },
      ];
    }

    const [items, total, pendingCount, successCount, rejectedCount, revenueAggregate] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        include: {
          user: {
            select: { id: true, displayName: true, email: true },
          },
          subscription: {
            include: { plan: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.payment.count({ where }),
      this.prisma.payment.count({ where: { status: PaymentStatus.PENDING } }),
      this.prisma.payment.count({ where: { status: PaymentStatus.SUCCESS } }),
      this.prisma.payment.count({ where: { status: PaymentStatus.REJECTED } }),
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCESS },
        _sum: { amount: true },
      }),
    ]);

    return {
      metrics: {
        totalPayments: total,
        pendingVerification: pendingCount,
        verifiedPayments: successCount,
        rejectedPayments: rejectedCount,
        totalRevenueEtb: Number(revenueAggregate._sum.amount || 0),
      },
      items: items.map((p) => ({
        ...p,
        amount: Number(p.amount),
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Admin: Get pending payments awaiting verification
   */
  async getAdminPendingPayments(query?: { page?: number; limit?: number }) {
    const page = Math.max(1, query?.page || 1);
    const limit = Math.min(50, Math.max(1, query?.limit || 20));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { status: PaymentStatus.PENDING },
        include: {
          user: {
            select: { id: true, displayName: true, email: true },
          },
          subscription: {
            include: { plan: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.payment.count({ where: { status: PaymentStatus.PENDING } }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Admin: Approve a submitted payment and activate the user's subscription
   */
  async approvePayment(paymentId: string, adminId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { subscription: { include: { plan: true } }, user: true },
    });

    if (!payment) {
      throw new NotFoundException('Payment record not found');
    }

    if (payment.status === PaymentStatus.SUCCESS) {
      throw new BadRequestException('This payment has already been verified and approved');
    }

    const durationDays = payment.subscription?.plan?.durationDays || 30;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.SUCCESS,
          verificationStatus: PaymentVerificationStatus.VERIFIED,
          verifiedAt: now,
          verifiedById: adminId,
        },
      });

      let updatedSub = null;
      if (payment.subscriptionId) {
        updatedSub = await tx.subscription.update({
          where: { id: payment.subscriptionId },
          data: {
            status: SubscriptionStatus.ACTIVE,
            startedAt: now,
            expiresAt,
          },
        });
      }

      if (payment.purpose === 'WHOLESALE_INQUIRY' && payment.consumedEntityId) {
        await tx.b2BInquiry.updateMany({
          where: { id: payment.consumedEntityId },
          data: {
            paymentStatus: 'PAID',
            status: 'PENDING_ADMIN_REVIEW',
          },
        });
      }

      return { payment: updatedPayment, subscription: updatedSub };
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'APPROVE_MANUAL_PAYMENT',
      entityType: 'PAYMENT',
      entityId: payment.id,
      metadata: {
        userId: payment.userId,
        reference: payment.merchantReference,
        amount: payment.amount,
        durationDays,
      },
    });

    if (payment.user?.email) {
      const isSub = payment.purpose === 'SUBSCRIPTION' || Boolean(payment.subscriptionId);
      const emailTitle = isSub
        ? 'Payment Approved & Subscription Active'
        : payment.purpose === 'PRICE_SUBMISSION'
        ? 'Price Submission Fee Verified'
        : 'Wholesale Inquiry Fee Verified';
      const emailBody = isSub
        ? 'Your payment has been verified by our administration team and your subscription is now active.'
        : payment.purpose === 'PRICE_SUBMISSION'
        ? 'Your price submission fee has been verified. You can now submit your market price observation.'
        : 'Your wholesale inquiry fee has been verified. Your inquiry is now queued for administrator review before vendor dispatch.';
      await this.emailService.sendTemplatedEmail({
        userId: payment.userId,
        recipientEmail: payment.user.email,
        notificationType: 'PAYMENT_CONFIRMATION',
        subject: `Payment Approved (${payment.amount} ${payment.currency}) — MarketLens ET`,
        dedupKey: `pay-approve:${payment.id}`,
        template: {
          recipientName: payment.user.displayName,
          title: emailTitle,
          bodyParagraphs: [emailBody],
          highlightBox: [
            { label: 'Reference', value: payment.merchantReference },
            { label: 'Amount', value: `${payment.amount} ${payment.currency}` },
            ...(isSub ? [{ label: 'Expires At', value: expiresAt.toDateString() }] : []),
          ],
          ctaLabel: isSub ? 'View Subscription' : payment.purpose === 'PRICE_SUBMISSION' ? 'Submit Price' : 'Explore Marketplace',
          ctaUrl: isSub ? '/my-subscription' : payment.purpose === 'PRICE_SUBMISSION' ? '/submit' : '/marketplace',
        },
      });
    }

    return {
      success: true,
      message: 'Payment approved and subscription activated successfully',
      payment: result.payment,
      subscription: result.subscription,
    };
  }

  /**
   * Admin: Reject a submitted payment with a specified reason
   */
  async rejectPayment(paymentId: string, adminId: string, reason: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { subscription: true },
    });

    if (!payment) {
      throw new NotFoundException('Payment record not found');
    }

    if (payment.status === PaymentStatus.SUCCESS) {
      throw new BadRequestException('Cannot reject a payment that has already been approved');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.REJECTED,
          rejectionReason: reason,
          verifiedAt: new Date(),
          verifiedById: adminId,
        },
      });

      if (payment.subscriptionId) {
        await tx.subscription.update({
          where: { id: payment.subscriptionId },
          data: {
            status: SubscriptionStatus.REJECTED,
          },
        });
      }

      return updatedPayment;
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'REJECT_MANUAL_PAYMENT',
      entityType: 'PAYMENT',
      entityId: payment.id,
      metadata: {
        userId: payment.userId,
        reference: payment.merchantReference,
        reason,
      },
    });

    return {
      success: true,
      message: 'Payment rejected',
      payment: result,
    };
  }
}


