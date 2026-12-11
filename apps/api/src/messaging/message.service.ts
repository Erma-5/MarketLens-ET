import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { MessageType, Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { EmailService, NotificationCategory } from '../email/email.service';
import { RecommendationService } from '../recommendations/recommendations.module';
import { ConversationService } from './conversation.service';
import { MessagingGateway } from './messaging.gateway';
import { SendMessageDto } from './dto/messaging.dto';

function sanitizeMessageText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

@Injectable()
export class MessageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly emailService: EmailService,
    private readonly conversationService: ConversationService,
    private readonly gateway: MessagingGateway,
    @Optional() private readonly recommendationService?: RecommendationService,
  ) {}

  async getMessages(
    conversationId: string,
    userId: string,
    options?: { cursor?: string; limit?: number; userRole?: Role; adminOverride?: boolean },
  ) {
    await this.conversationService.assertParticipant(
      conversationId,
      userId,
      Boolean(options?.adminOverride),
      options?.userRole,
    );

    const limit = Math.min(Math.max(options?.limit || 30, 1), 100);

    const messages = await this.prisma.message.findMany({
      where: {
        conversationId,
      },
      include: {
        sender: {
          select: {
            id: true,
            displayName: true,
            role: true,
            vendorProfile: { select: { businessName: true, verificationStatus: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(options?.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
    });

    const hasMore = messages.length > limit;
    const pageItems = hasMore ? messages.slice(0, limit) : messages;
    const nextCursor = hasMore ? pageItems[pageItems.length - 1].id : null;

    return {
      items: pageItems.reverse(),
      hasMore,
      nextCursor,
    };
  }

  async sendMessage(conversationId: string, senderId: string, dto: SendMessageDto) {
    await this.conversationService.assertNotSuspended(senderId);
    await this.conversationService.assertParticipant(conversationId, senderId);

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        product: { select: { id: true, name: true } },
        participants: {
          include: {
            user: {
              select: { id: true, displayName: true, email: true, role: true },
            },
          },
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const otherParticipants = conversation.participants.filter((p) => p.userId !== senderId);
    for (const other of otherParticipants) {
      await this.conversationService.assertNotBlocked(senderId, other.userId);
    }

    const cleanContent = sanitizeMessageText(dto.content);
    if (!cleanContent && !dto.attachmentUrl) {
      throw new BadRequestException('Message content or attachment is required.');
    }

    const sender = conversation.participants.find((p) => p.userId === senderId)?.user;

    const message = await this.prisma.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: {
          conversationId,
          senderId,
          messageType: dto.messageType || MessageType.TEXT,
          content: cleanContent,
          attachmentUrl: dto.attachmentUrl || null,
          attachmentName: dto.attachmentName || null,
          attachmentMimeType: dto.attachmentMimeType || null,
          attachmentSize: dto.attachmentSize || null,
        },
        include: {
          sender: {
            select: {
              id: true,
              displayName: true,
              role: true,
              vendorProfile: { select: { businessName: true, verificationStatus: true } },
            },
          },
        },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      await tx.conversationParticipant.update({
        where: { conversationId_userId: { conversationId, userId: senderId } },
        data: { lastReadAt: new Date() },
      });

      return created;
    });

    // Real-time WebSocket broadcast
    this.gateway.emitToConversation(conversationId, 'message:new', message);

    if (this.recommendationService && conversation.product?.id) {
      this.recommendationService
        .trackBehavior(senderId, {
          eventType: 'MESSAGE_SENT',
          productId: conversation.product.id,
        })
        .catch(() => {});
    }

    const emailType: NotificationCategory =
      conversation.conversationType === 'DEMAND_INQUIRY'
        ? 'DEMAND_RESPONSE'
        : conversation.conversationType === 'PRODUCT_INQUIRY'
        ? 'PURCHASE_INQUIRY'
        : 'NEW_MESSAGE';

    // Notify recipients in-app, via socket, and via email
    for (const recipient of otherParticipants) {
      const notif = await this.prisma.notification.create({
        data: {
          userId: recipient.userId,
          type: 'NEW_MESSAGE',
          title: `New message from ${sender?.displayName || 'MarketLens User'}`,
          message: cleanContent.slice(0, 140) || 'Sent an attachment',
          link: `/messages/${conversationId}`,
        },
      });

      this.gateway.emitToUser(recipient.userId, 'message:new', {
        conversationId,
        message,
      });
      this.gateway.emitToUser(recipient.userId, 'notification:new', notif);

      if (recipient.user?.email) {
        await this.emailService.sendTemplatedEmail({
          userId: recipient.userId,
          recipientEmail: recipient.user.email,
          notificationType: emailType,
          subject: `New message from ${sender?.displayName || 'a MarketLens user'}${conversation.product ? ` regarding ${conversation.product.name}` : ''}`,
          dedupKey: `msg:${conversationId}:${recipient.userId}:${Math.floor(Date.now() / (5 * 60 * 1000))}`,
          template: {
            recipientName: recipient.user.displayName,
            title: 'You have a new message on MarketLens ET',
            bodyParagraphs: [
              `${sender?.displayName || 'A user'} sent you a message${conversation.product ? ` about ${conversation.product.name}` : ''}:`,
              `"${cleanContent.slice(0, 240)}"`,
            ],
            ctaLabel: 'Reply in Messages',
            ctaUrl: `/messages/${conversationId}`,
          },
        });
      }
    }

    return message;
  }

  async markAsRead(conversationId: string, userId: string) {
    await this.conversationService.assertParticipant(conversationId, userId);

    const now = new Date();
    await this.prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: now },
    });

    this.gateway.emitToConversation(conversationId, 'message:read', {
      conversationId,
      userId,
      lastReadAt: now.toISOString(),
    });

    return { success: true, lastReadAt: now };
  }

  async reportMessage(messageId: string, reporterId: string, reason: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });
    if (!message) throw new NotFoundException('Message not found');

    await this.conversationService.assertParticipant(message.conversationId, reporterId);

    const report = await this.prisma.$transaction(async (tx) => {
      await tx.message.update({
        where: { id: messageId },
        data: { isReported: true },
      });

      return tx.messageReport.create({
        data: {
          messageId,
          conversationId: message.conversationId,
          reporterId,
          reason: sanitizeMessageText(reason),
        },
      });
    });

    await this.auditService.logAction({
      actorId: reporterId,
      action: 'MESSAGE_REPORTED',
      entityType: 'MESSAGE_REPORT',
      entityId: report.id,
      metadata: { messageId, conversationId: message.conversationId },
    });

    return report;
  }

  async deleteMessage(messageId: string, userId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });
    if (!message) throw new NotFoundException('Message not found');
    if (message.senderId !== userId) {
      throw new ForbiddenException('You can only delete your own messages.');
    }

    return this.prisma.message.update({
      where: { id: messageId },
      data: {
        deletedAt: new Date(),
        content: '[Message deleted by sender]',
        attachmentUrl: null,
      },
    });
  }
}
