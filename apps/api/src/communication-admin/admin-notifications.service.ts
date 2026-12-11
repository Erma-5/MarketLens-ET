import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import {
  CampaignStatus,
  DeliveryChannel,
  EmailDeliveryStatus,
  NotificationPriority,
  Role,
  TargetGroupType,
} from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { EmailService } from '../email/email.service';
import { MessagingGateway } from '../messaging/messaging.gateway';

export interface CampaignTargetInput {
  targetGroup: TargetGroupType;
  targetUserIds?: string[];
  targetAttributeFilter?: {
    role?: Role;
    vendorVerificationStatus?: string;
    hasActiveSubscription?: boolean;
  };
}

export interface CreateCampaignInput extends CampaignTargetInput {
  title: string;
  message: string;
  priority?: NotificationPriority;
  deliveryChannel?: DeliveryChannel;
  attachmentUrl?: string;
  attachmentName?: string;
  actionLabel?: string;
  actionUrl?: string;
  scheduledFor?: string;
}

@Injectable()
export class AdminNotificationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AdminNotificationsService.name);
  private schedulerTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly emailService: EmailService,
    private readonly gateway: MessagingGateway,
  ) {}

  onModuleInit() {
    this.schedulerTimer = setInterval(() => {
      this.processScheduledCampaigns().catch((err) => {
        this.logger.error(`Scheduled campaign runner error: ${err?.message}`);
      });
    }, 30000);
  }

  onModuleDestroy() {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  /**
   * Strictly resolves eligible recipients on the backend.
   * Ensures Demanders-Only never includes Suppliers, and Suppliers-Only never includes pure Demanders.
   */
  async resolveEligibleRecipients(input: CampaignTargetInput) {
    const baseWhere: any = { accountStatus: 'ACTIVE' };

    if (input.targetGroup === TargetGroupType.DEMANDERS_ONLY) {
      baseWhere.role = { in: [Role.USER, Role.B2B_BUYER] };
      baseWhere.vendorProfile = { is: null };
    } else if (input.targetGroup === TargetGroupType.SUPPLIERS_ONLY) {
      baseWhere.OR = [
        { role: Role.VENDOR },
        { vendorProfile: { isNot: null } },
      ];
    } else if (input.targetGroup === TargetGroupType.SPECIFIC_USERS) {
      const ids = Array.isArray(input.targetUserIds)
        ? input.targetUserIds.filter((id) => typeof id === 'string' && id.trim())
        : [];
      if (ids.length === 0) {
        throw new BadRequestException('At least one specific recipient must be selected.');
      }
      baseWhere.id = { in: ids };
    } else if (input.targetGroup === TargetGroupType.USER_GROUPS) {
      const filter = input.targetAttributeFilter || {};
      if (filter.role) {
        baseWhere.role = filter.role;
      }
      if (filter.vendorVerificationStatus) {
        baseWhere.vendorProfile = {
          is: { verificationStatus: filter.vendorVerificationStatus },
        };
      }
      if (filter.hasActiveSubscription === true) {
        baseWhere.subscriptions = {
          some: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
        };
      } else if (filter.hasActiveSubscription === false) {
        baseWhere.subscriptions = {
          none: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
        };
      }
    }

    return this.prisma.user.findMany({
      where: baseWhere,
      select: {
        id: true,
        displayName: true,
        email: true,
        role: true,
        vendorProfile: {
          select: { id: true, businessName: true, verificationStatus: true },
        },
      },
      orderBy: { displayName: 'asc' },
    });
  }

  async previewCampaign(input: CampaignTargetInput) {
    const recipients = await this.resolveEligibleRecipients(input);

    const groupLabels: Record<TargetGroupType, string> = {
      ALL_USERS: 'All Active Users',
      DEMANDERS_ONLY: 'Demanders Only (Shoppers & B2B Buyers — excludes Suppliers)',
      SUPPLIERS_ONLY: 'Suppliers Only (Registered Vendors — excludes pure Demanders)',
      SPECIFIC_USERS: 'Selected Specific Users',
      USER_GROUPS: 'Selected User Attribute Group',
    };

    return {
      estimatedCount: recipients.length,
      targetGroup: input.targetGroup,
      audienceLabel: groupLabels[input.targetGroup],
      sampleRecipients: recipients.slice(0, 8).map((r) => ({
        id: r.id,
        displayName: r.vendorProfile?.businessName || r.displayName,
        role: r.role,
      })),
    };
  }

  async createCampaign(adminId: string, input: CreateCampaignInput) {
    const title = input.title?.trim();
    const message = input.message?.trim();
    if (!title || !message) {
      throw new BadRequestException('Notification title and message content are required.');
    }

    const recipients = await this.resolveEligibleRecipients(input);
    if (recipients.length === 0) {
      throw new BadRequestException('No eligible active recipients matched the selected target group.');
    }

    let scheduledDate: Date | null = null;
    if (input.scheduledFor) {
      scheduledDate = new Date(input.scheduledFor);
      if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
        throw new BadRequestException('Scheduled delivery time must be in the future.');
      }
    }

    const dedupHash = crypto
      .createHash('sha256')
      .update(
        JSON.stringify({
          title,
          message,
          targetGroup: input.targetGroup,
          targetUserIds: input.targetUserIds || [],
          targetAttributeFilter: input.targetAttributeFilter || {},
        }),
      )
      .digest('hex');

    // Prevent accidental duplicate campaign within 2 minutes
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const duplicate = await this.prisma.adminNotificationCampaign.findFirst({
      where: {
        dedupHash,
        createdAt: { gte: twoMinutesAgo },
        status: { not: CampaignStatus.CANCELLED },
      },
    });
    if (duplicate) {
      throw new BadRequestException(
        'An identical notification campaign was just created. Duplicate submission prevented.',
      );
    }

    const campaign = await this.prisma.$transaction(async (tx) => {
      const created = await tx.adminNotificationCampaign.create({
        data: {
          title,
          message,
          priority: input.priority || NotificationPriority.NORMAL,
          deliveryChannel: input.deliveryChannel || DeliveryChannel.BOTH,
          targetGroup: input.targetGroup,
          targetAttributeFilter: input.targetAttributeFilter
            ? (input.targetAttributeFilter as any)
            : undefined,
          targetUserIds: input.targetUserIds ? (input.targetUserIds as any) : undefined,
          attachmentUrl: input.attachmentUrl || null,
          attachmentName: input.attachmentName || null,
          actionLabel: input.actionLabel?.trim() || null,
          actionUrl: input.actionUrl?.trim() || null,
          scheduledFor: scheduledDate,
          status: scheduledDate ? CampaignStatus.SCHEDULED : CampaignStatus.SENDING,
          totalRecipients: recipients.length,
          dedupHash,
          createdById: adminId,
        },
      });

      await tx.adminNotificationRecipient.createMany({
        data: recipients.map((r) => ({
          campaignId: created.id,
          userId: r.id,
          inAppStatus:
            created.deliveryChannel === DeliveryChannel.EMAIL ? 'SKIPPED' : 'PENDING',
          emailStatus:
            created.deliveryChannel === DeliveryChannel.IN_APP ? 'SKIPPED' : 'PENDING',
        })),
      });

      return created;
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: scheduledDate ? 'ADMIN_CAMPAIGN_SCHEDULED' : 'ADMIN_CAMPAIGN_CREATED',
      entityType: 'ADMIN_NOTIFICATION_CAMPAIGN',
      entityId: campaign.id,
      metadata: {
        title,
        targetGroup: input.targetGroup,
        deliveryChannel: campaign.deliveryChannel,
        priority: campaign.priority,
        totalRecipients: recipients.length,
        scheduledFor: scheduledDate?.toISOString() || null,
      },
    });

    if (!scheduledDate) {
      return this.dispatchCampaign(campaign.id);
    }

    return campaign;
  }

  async dispatchCampaign(campaignId: string) {
    const campaign = await this.prisma.adminNotificationCampaign.findUnique({
      where: { id: campaignId },
      include: {
        recipients: {
          include: {
            user: {
              select: { id: true, displayName: true, email: true, role: true },
            },
          },
        },
      },
    });

    if (!campaign) throw new NotFoundException('Campaign not found');

    await this.prisma.adminNotificationCampaign.update({
      where: { id: campaignId },
      data: { status: CampaignStatus.SENDING },
    });

    const sendInApp =
      campaign.deliveryChannel === DeliveryChannel.IN_APP ||
      campaign.deliveryChannel === DeliveryChannel.BOTH;
    const sendEmail =
      campaign.deliveryChannel === DeliveryChannel.EMAIL ||
      campaign.deliveryChannel === DeliveryChannel.BOTH;

    let sentCount = 0;
    let failedCount = 0;

    for (const rec of campaign.recipients) {
      let inAppStatus = sendInApp ? 'PENDING' : 'SKIPPED';
      let emailStatus = sendEmail ? 'PENDING' : 'SKIPPED';
      let emailNotificationId: string | null = null;
      let errorMsg: string | null = null;

      if (sendInApp) {
        try {
          const notif = await this.prisma.notification.create({
            data: {
              userId: rec.userId,
              type: 'ADMIN_CAMPAIGN',
              priority: campaign.priority,
              title: campaign.title,
              message: campaign.message,
              link: campaign.actionUrl || '/messages',
              actionLabel: campaign.actionLabel || null,
              attachmentUrl: campaign.attachmentUrl || null,
              campaignId: campaign.id,
              campaignRecipientId: rec.id,
            },
          });
          this.gateway.emitToUser(rec.userId, 'notification:new', notif);
          inAppStatus = 'SENT';
        } catch (err: any) {
          inAppStatus = 'FAILED';
          errorMsg = err?.message || 'In-app delivery error';
        }
      }

      if (sendEmail && rec.user?.email) {
        const emailCategory =
          campaign.priority === NotificationPriority.URGENT
            ? 'SECURITY_ALERT'
            : 'ADMIN_ANNOUNCEMENT';
        const emailResult = await this.emailService.sendTemplatedEmail({
          userId: rec.userId,
          recipientEmail: rec.user.email,
          notificationType: emailCategory,
          subject: `[${campaign.priority}] ${campaign.title}`,
          dedupKey: `campaign:${campaign.id}:${rec.userId}`,
          template: {
            recipientName: rec.user.displayName,
            title: campaign.title,
            bodyParagraphs: [campaign.message],
            highlightBox: [
              { label: 'Priority', value: campaign.priority },
              { label: 'Audience', value: campaign.targetGroup.replace(/_/g, ' ') },
            ],
            ctaLabel: campaign.actionLabel || 'Open MarketLens ET',
            ctaUrl: campaign.actionUrl || '/',
          },
        });

        emailNotificationId = emailResult.id;
        if (emailResult.status === EmailDeliveryStatus.SENT) {
          emailStatus = 'SENT';
        } else if (emailResult.status === EmailDeliveryStatus.SKIPPED_PREFERENCE) {
          emailStatus = 'SKIPPED';
        } else {
          emailStatus = 'FAILED';
          errorMsg = emailResult.errorMessage || 'Email provider delivery failed';
        }
      }

      const recipientSucceeded =
        inAppStatus === 'SENT' || emailStatus === 'SENT' || (!sendInApp && emailStatus === 'SKIPPED');
      if (recipientSucceeded && emailStatus !== 'FAILED' && inAppStatus !== 'FAILED') {
        sentCount++;
      } else if (emailStatus === 'FAILED' || inAppStatus === 'FAILED') {
        failedCount++;
      } else {
        sentCount++;
      }

      await this.prisma.adminNotificationRecipient.update({
        where: { id: rec.id },
        data: {
          inAppStatus,
          emailStatus,
          emailNotificationId,
          errorMessage: errorMsg,
        },
      });
    }

    const finalStatus =
      sentCount === 0 && failedCount > 0 ? CampaignStatus.FAILED : CampaignStatus.COMPLETED;

    const updated = await this.prisma.adminNotificationCampaign.update({
      where: { id: campaignId },
      data: {
        status: finalStatus,
        sentCount,
        failedCount,
        sentAt: new Date(),
      },
    });

    await this.auditService.logAction({
      actorId: campaign.createdById,
      action: 'ADMIN_CAMPAIGN_DISPATCHED',
      entityType: 'ADMIN_NOTIFICATION_CAMPAIGN',
      entityId: campaignId,
      metadata: {
        targetGroup: campaign.targetGroup,
        status: finalStatus,
        sentCount,
        failedCount,
      },
    });

    return updated;
  }

  async processScheduledCampaigns() {
    const due = await this.prisma.adminNotificationCampaign.findMany({
      where: {
        status: CampaignStatus.SCHEDULED,
        scheduledFor: { lte: new Date() },
      },
      select: { id: true },
      take: 10,
    });

    for (const c of due) {
      await this.dispatchCampaign(c.id);
    }
  }

  async listCampaigns(filters?: {
    targetGroup?: TargetGroupType;
    status?: CampaignStatus;
    priority?: NotificationPriority;
  }) {
    return this.prisma.adminNotificationCampaign.findMany({
      where: {
        ...(filters?.targetGroup ? { targetGroup: filters.targetGroup } : {}),
        ...(filters?.status ? { status: filters.status } : {}),
        ...(filters?.priority ? { priority: filters.priority } : {}),
      },
      include: {
        createdBy: { select: { id: true, displayName: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getCampaignDetails(campaignId: string) {
    const campaign = await this.prisma.adminNotificationCampaign.findUnique({
      where: { id: campaignId },
      include: {
        createdBy: { select: { id: true, displayName: true, role: true } },
        recipients: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                role: true,
                vendorProfile: { select: { businessName: true, verificationStatus: true } },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!campaign) throw new NotFoundException('Notification campaign not found');
    return campaign;
  }

  async retryFailedCampaignEmails(campaignId: string, adminId: string) {
    const campaign = await this.prisma.adminNotificationCampaign.findUnique({
      where: { id: campaignId },
      include: {
        recipients: {
          where: { emailStatus: 'FAILED' },
          include: {
            user: { select: { id: true, displayName: true, email: true } },
          },
        },
      },
    });

    if (!campaign) throw new NotFoundException('Notification campaign not found');

    let retried = 0;
    let succeeded = 0;

    for (const rec of campaign.recipients) {
      if (!rec.user?.email) continue;
      retried++;
      const res = await this.emailService.sendTemplatedEmail({
        userId: rec.userId,
        recipientEmail: rec.user.email,
        notificationType:
          campaign.priority === NotificationPriority.URGENT
            ? 'SECURITY_ALERT'
            : 'ADMIN_ANNOUNCEMENT',
        subject: `[${campaign.priority}] ${campaign.title}`,
        template: {
          recipientName: rec.user.displayName,
          title: campaign.title,
          bodyParagraphs: [campaign.message],
          ctaLabel: campaign.actionLabel || 'Open MarketLens ET',
          ctaUrl: campaign.actionUrl || '/',
        },
      });

      const isSent = res.status === EmailDeliveryStatus.SENT;
      if (isSent) succeeded++;

      await this.prisma.adminNotificationRecipient.update({
        where: { id: rec.id },
        data: {
          emailStatus: isSent ? 'SENT' : 'FAILED',
          emailNotificationId: res.id,
          errorMessage: isSent ? null : res.errorMessage,
        },
      });
    }

    if (succeeded > 0) {
      await this.prisma.adminNotificationCampaign.update({
        where: { id: campaignId },
        data: {
          sentCount: { increment: succeeded },
          failedCount: { decrement: Math.min(succeeded, campaign.failedCount) },
        },
      });
    }

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_CAMPAIGN_RETRY_FAILED',
      entityType: 'ADMIN_NOTIFICATION_CAMPAIGN',
      entityId: campaignId,
      metadata: { retried, succeeded },
    });

    return { retried, succeeded };
  }

  async cancelScheduledCampaign(campaignId: string, adminId: string) {
    const campaign = await this.prisma.adminNotificationCampaign.findUnique({
      where: { id: campaignId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');
    if (campaign.status !== CampaignStatus.SCHEDULED) {
      throw new BadRequestException('Only scheduled campaigns can be cancelled.');
    }

    const updated = await this.prisma.adminNotificationCampaign.update({
      where: { id: campaignId },
      data: { status: CampaignStatus.CANCELLED },
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_CAMPAIGN_CANCELLED',
      entityType: 'ADMIN_NOTIFICATION_CAMPAIGN',
      entityId: campaignId,
    });

    return updated;
  }

  async searchUsersForTargeting(search?: string, role?: Role) {
    return this.prisma.user.findMany({
      where: {
        accountStatus: 'ACTIVE',
        ...(role ? { role } : {}),
        ...(search?.trim()
          ? {
              OR: [
                { displayName: { contains: search.trim() } },
                { vendorProfile: { businessName: { contains: search.trim() } } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        displayName: true,
        role: true,
        vendorProfile: { select: { businessName: true, verificationStatus: true } },
      },
      take: 30,
      orderBy: { displayName: 'asc' },
    });
  }
}
