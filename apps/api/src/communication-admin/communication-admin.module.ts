import {
  Module,
  Injectable,
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsArray,
  IsObject,
  MaxLength,
} from 'class-validator';
import {
  CampaignStatus,
  ConversationType,
  DeliveryChannel,
  MessageReportStatus,
  MessageType,
  NotificationPriority,
  Role,
  TargetGroupType,
} from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { EmailService } from '../email/email.service';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { MessagingModule } from '../messaging/messaging.module';
import { ConversationService } from '../messaging/conversation.service';
import { MessageService } from '../messaging/message.service';
import { MessagingGateway } from '../messaging/messaging.gateway';
import { AdminNotificationsService } from './admin-notifications.service';

export class PreviewCampaignDto {
  @IsEnum(TargetGroupType)
  targetGroup!: TargetGroupType;

  @IsOptional()
  @IsArray()
  targetUserIds?: string[];

  @IsOptional()
  @IsObject()
  targetAttributeFilter?: {
    role?: Role;
    vendorVerificationStatus?: string;
    hasActiveSubscription?: boolean;
  };
}

export class CreateCampaignDto extends PreviewCampaignDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  message!: string;

  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @IsOptional()
  @IsEnum(DeliveryChannel)
  deliveryChannel?: DeliveryChannel;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  attachmentUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  attachmentName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  actionLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  actionUrl?: string;

  @IsOptional()
  @IsString()
  scheduledFor?: string;
}

export class AdminAnnouncementDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  message!: string;

  @IsOptional()
  @IsString()
  targetRole?: Role | 'ALL';

  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;
}

export class AdminDirectMessageDto {
  @IsString()
  @IsNotEmpty()
  recipientId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  subject?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  message!: string;

  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;
}

export class ResolveReportDto {
  @IsEnum(MessageReportStatus)
  status!: MessageReportStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  adminNotes?: string;
}

export class SuspendMessagingDto {
  @IsBoolean()
  suspended!: boolean;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}

@Injectable()
export class CommunicationAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly emailService: EmailService,
    private readonly conversationService: ConversationService,
    private readonly messageService: MessageService,
    private readonly gateway: MessagingGateway,
  ) {}

  async sendAnnouncement(adminId: string, dto: AdminAnnouncementDto) {
    const where: any = { accountStatus: 'ACTIVE' };
    if (dto.targetRole && dto.targetRole !== 'ALL') {
      where.role = dto.targetRole;
    }

    const recipients = await this.prisma.user.findMany({
      where,
      select: { id: true, displayName: true, email: true },
    });

    if (recipients.length === 0) {
      throw new BadRequestException('No active users matched the selected target group.');
    }

    await this.prisma.notification.createMany({
      data: recipients.map((u) => ({
        userId: u.id,
        type: 'ADMIN_ANNOUNCEMENT',
        title: dto.title.trim(),
        message: dto.message.trim(),
        link: '/messages',
      })),
    });

    for (const u of recipients) {
      this.gateway.emitToUser(u.id, 'notification:new', {
        type: 'ADMIN_ANNOUNCEMENT',
        title: dto.title.trim(),
        message: dto.message.trim(),
      });

      if (dto.sendEmail !== false && u.email) {
        await this.emailService.sendTemplatedEmail({
          userId: u.id,
          recipientEmail: u.email,
          notificationType: 'ADMIN_ANNOUNCEMENT',
          subject: `[MarketLens ET Announcement] ${dto.title.trim()}`,
          dedupKey: `announce:${adminId}:${u.id}:${dto.title.trim().slice(0, 40)}:${Math.floor(Date.now() / (5 * 60 * 1000))}`,
          template: {
            recipientName: u.displayName,
            title: dto.title.trim(),
            bodyParagraphs: [dto.message.trim()],
            ctaLabel: 'Open MarketLens ET',
            ctaUrl: '/',
          },
        });
      }
    }

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_ANNOUNCEMENT_SENT',
      entityType: 'NOTIFICATION_BROADCAST',
      entityId: dto.targetRole || 'ALL',
      metadata: {
        title: dto.title,
        recipientCount: recipients.length,
        sendEmail: dto.sendEmail !== false,
      },
    });

    return {
      success: true,
      recipientCount: recipients.length,
    };
  }

  async sendDirectUserMessage(adminId: string, dto: AdminDirectMessageDto) {
    const conv = await this.conversationService.createOrGetConversation(adminId, {
      recipientId: dto.recipientId,
      conversationType: ConversationType.ADMIN_SUPPORT,
      subject: dto.subject || 'Official MarketLens ET Administration Notice',
    });

    const msg = await this.messageService.sendMessage(conv.id, adminId, {
      content: dto.message,
      messageType: MessageType.ADMIN_ANNOUNCEMENT,
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_DIRECT_MESSAGE_SENT',
      entityType: 'CONVERSATION',
      entityId: conv.id,
      metadata: { recipientId: dto.recipientId, subject: dto.subject },
    });

    return { conversation: conv, message: msg };
  }

  async listReportedMessages(status?: MessageReportStatus) {
    return this.prisma.messageReport.findMany({
      where: status ? { status } : undefined,
      include: {
        reporter: { select: { id: true, displayName: true, role: true } },
        message: {
          include: {
            sender: {
              select: {
                id: true,
                displayName: true,
                role: true,
                messagingSuspended: true,
              },
            },
          },
        },
        conversation: {
          select: {
            id: true,
            conversationType: true,
            subject: true,
            product: { select: { name: true } },
          },
        },
        resolvedBy: { select: { id: true, displayName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async inspectReportedConversation(conversationId: string, adminId: string, adminRole: Role) {
    const hasReport = await this.prisma.messageReport.findFirst({
      where: { conversationId },
      select: { id: true },
    });
    if (!hasReport) {
      throw new NotFoundException('No reported messages found for this conversation.');
    }

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_INSPECT_REPORTED_CONVERSATION',
      entityType: 'CONVERSATION',
      entityId: conversationId,
    });

    return this.messageService.getMessages(conversationId, adminId, {
      limit: 50,
      userRole: adminRole,
      adminOverride: true,
    });
  }

  async resolveReport(reportId: string, adminId: string, dto: ResolveReportDto) {
    const existing = await this.prisma.messageReport.findUnique({ where: { id: reportId } });
    if (!existing) throw new NotFoundException('Message report not found');

    const updated = await this.prisma.messageReport.update({
      where: { id: reportId },
      data: {
        status: dto.status,
        adminNotes: dto.adminNotes?.trim() || null,
        resolvedById: adminId,
        resolvedAt: new Date(),
      },
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_MESSAGE_REPORT_UPDATED',
      entityType: 'MESSAGE_REPORT',
      entityId: reportId,
      metadata: { status: dto.status, adminNotes: dto.adminNotes },
    });

    return updated;
  }

  async setMessagingPrivilege(userId: string, adminId: string, dto: SuspendMessagingDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, displayName: true, email: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        messagingSuspended: dto.suspended,
        messagingSuspensionReason: dto.suspended ? dto.reason.trim() : null,
      },
      select: {
        id: true,
        displayName: true,
        messagingSuspended: true,
        messagingSuspensionReason: true,
      },
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: dto.suspended ? 'MESSAGING_PRIVILEGE_SUSPENDED' : 'MESSAGING_PRIVILEGE_RESTORED',
      entityType: 'USER',
      entityId: userId,
      metadata: { reason: dto.reason },
    });

    await this.prisma.notification.create({
      data: {
        userId,
        type: 'SECURITY_ALERT',
        title: dto.suspended
          ? 'Messaging Privileges Suspended'
          : 'Messaging Privileges Restored',
        message: dto.suspended
          ? `Your messaging privileges have been suspended by administration. Reason: ${dto.reason}`
          : `Your messaging privileges have been restored. Note: ${dto.reason}`,
        link: '/messages',
      },
    });

    if (user.email) {
      await this.emailService.sendTemplatedEmail({
        userId,
        recipientEmail: user.email,
        notificationType: 'SECURITY_ALERT',
        subject: dto.suspended
          ? 'Important: Messaging Privileges Suspended on MarketLens ET'
          : 'Messaging Privileges Restored on MarketLens ET',
        template: {
          recipientName: user.displayName,
          title: dto.suspended
            ? 'Messaging Privileges Suspended'
            : 'Messaging Privileges Restored',
          bodyParagraphs: [
            dto.suspended
              ? 'An administrator has temporarily suspended your direct messaging privileges.'
              : 'Your direct messaging privileges on MarketLens ET have been restored.',
            `Reason: ${dto.reason}`,
          ],
          ctaLabel: 'Open MarketLens ET',
          ctaUrl: '/',
        },
      });
    }

    return updated;
  }

  async getEmailDeliveryLogs(status?: string, notificationType?: string) {
    return this.prisma.emailNotification.findMany({
      where: {
        ...(status ? { status: status as any } : {}),
        ...(notificationType ? { notificationType } : {}),
      },
      include: {
        user: { select: { id: true, displayName: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}

@ApiTags('Communication Administration')
@ApiBearerAuth()
@Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.MODERATOR)
@Controller('admin/communications')
export class CommunicationAdminController {
  constructor(
    private readonly adminService: CommunicationAdminService,
    private readonly campaignsService: AdminNotificationsService,
  ) {}

  @Post('announce')
  @ApiOperation({ summary: 'Send announcement to all users or a specific role group' })
  async announce(
    @CurrentUser('id') adminId: string,
    @Body() dto: AdminAnnouncementDto,
  ) {
    return this.adminService.sendAnnouncement(adminId, dto);
  }

  @Post('direct')
  @ApiOperation({ summary: 'Send direct administrative message to a user' })
  async sendDirect(
    @CurrentUser('id') adminId: string,
    @Body() dto: AdminDirectMessageDto,
  ) {
    return this.adminService.sendDirectUserMessage(adminId, dto);
  }

  @Get('reports')
  @ApiOperation({ summary: 'List reported messages for investigation' })
  async listReports(@Query('status') status?: MessageReportStatus) {
    return this.adminService.listReportedMessages(status);
  }

  @Get('reports/:conversationId/messages')
  @ApiOperation({ summary: 'Inspect messages inside a reported conversation (audit-logged)' })
  async inspectConversation(
    @Param('conversationId') conversationId: string,
    @CurrentUser() admin: { id: string; role: Role },
  ) {
    return this.adminService.inspectReportedConversation(conversationId, admin.id, admin.role);
  }

  @Patch('reports/:id')
  @ApiOperation({ summary: 'Update status and notes on a reported message' })
  async resolveReport(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body() dto: ResolveReportDto,
  ) {
    return this.adminService.resolveReport(id, adminId, dto);
  }

  @Patch('users/:userId/messaging-privilege')
  @ApiOperation({ summary: 'Suspend or restore a user messaging privilege with audit reason' })
  async setMessagingPrivilege(
    @Param('userId') userId: string,
    @CurrentUser('id') adminId: string,
    @Body() dto: SuspendMessagingDto,
  ) {
    return this.adminService.setMessagingPrivilege(userId, adminId, dto);
  }

  @Get('email-logs')
  @ApiOperation({ summary: 'View transactional email delivery and notification logs' })
  async getEmailLogs(
    @Query('status') status?: string,
    @Query('notificationType') notificationType?: string,
  ) {
    return this.adminService.getEmailDeliveryLogs(status, notificationType);
  }

  // --- Independent Targeted Notification Campaigns (Section 12) ---

  @Get('users/search')
  @ApiOperation({ summary: 'Search active users for specific recipient targeting' })
  async searchUsers(
    @Query('search') search?: string,
    @Query('role') role?: Role,
  ) {
    return this.campaignsService.searchUsersForTargeting(search, role);
  }

  @Post('campaigns/preview')
  @ApiOperation({ summary: 'Preview targeted audience & estimated recipient count before sending' })
  async previewCampaign(@Body() dto: PreviewCampaignDto) {
    return this.campaignsService.previewCampaign(dto);
  }

  @Post('campaigns')
  @ApiOperation({ summary: 'Create and send or schedule a targeted admin notification campaign' })
  async createCampaign(
    @CurrentUser('id') adminId: string,
    @Body() dto: CreateCampaignDto,
  ) {
    return this.campaignsService.createCampaign(adminId, dto);
  }

  @Get('campaigns')
  @ApiOperation({ summary: 'List targeted notification campaigns with filters' })
  async listCampaigns(
    @Query('targetGroup') targetGroup?: TargetGroupType,
    @Query('status') status?: CampaignStatus,
    @Query('priority') priority?: NotificationPriority,
  ) {
    return this.campaignsService.listCampaigns({ targetGroup, status, priority });
  }

  @Get('campaigns/:id')
  @ApiOperation({ summary: 'Get campaign details and per-recipient delivery/read tracking' })
  async getCampaignDetails(@Param('id') id: string) {
    return this.campaignsService.getCampaignDetails(id);
  }

  @Post('campaigns/:id/retry-failed')
  @ApiOperation({ summary: 'Retry failed email deliveries for a campaign' })
  async retryCampaignFailed(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.campaignsService.retryFailedCampaignEmails(id, adminId);
  }

  @Patch('campaigns/:id/cancel')
  @ApiOperation({ summary: 'Cancel a scheduled notification campaign' })
  async cancelCampaign(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.campaignsService.cancelScheduledCampaign(id, adminId);
  }
}

@Module({
  imports: [MessagingModule],
  controllers: [CommunicationAdminController],
  providers: [CommunicationAdminService, AdminNotificationsService, PrismaService],
  exports: [CommunicationAdminService, AdminNotificationsService],
})
export class CommunicationAdminModule {}
