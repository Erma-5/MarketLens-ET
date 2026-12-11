import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { ConversationType, Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateConversationDto } from './dto/messaging.dto';

const SAFE_USER_SELECT = {
  id: true,
  displayName: true,
  role: true,
  reputationScore: true,
  messagingSuspended: true,
  vendorProfile: {
    select: {
      id: true,
      businessName: true,
      verificationStatus: true,
      ratingAverage: true,
    },
  },
};

@Injectable()
export class ConversationService {
  constructor(private readonly prisma: PrismaService) {}

  async assertNotSuspended(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, messagingSuspended: true, messagingSuspensionReason: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (user.messagingSuspended) {
      throw new ForbiddenException(
        `Your messaging privileges are currently suspended. Reason: ${user.messagingSuspensionReason || 'Policy violation'}`,
      );
    }
  }

  async assertNotBlocked(userA: string, userB: string) {
    const block = await this.prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: userA, blockedId: userB },
          { blockerId: userB, blockedId: userA },
        ],
      },
    });
    if (block) {
      throw new ForbiddenException('Communication is restricted because one party has blocked the other.');
    }
  }

  async assertParticipant(conversationId: string, userId: string, allowAdminOverride = false, userRole?: Role) {
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
    if (participant) return participant;

    if (
      allowAdminOverride &&
      (userRole === Role.ADMIN || userRole === Role.SUPER_ADMIN || userRole === Role.MODERATOR)
    ) {
      return null;
    }

    throw new ForbiddenException('You are not an authorized participant of this conversation.');
  }

  private canInitiateConversation(
    senderRole: Role,
    recipientRole: Role,
    hasDemandContext: boolean,
    hasProductOrAdContext: boolean,
  ): boolean {
    const staffRoles: Role[] = [Role.ADMIN, Role.SUPER_ADMIN, Role.MODERATOR];
    if (staffRoles.includes(senderRole) || staffRoles.includes(recipientRole)) {
      return true;
    }
    // Demanders / Shoppers contacting Vendors or Transport Partners
    if (recipientRole === Role.VENDOR || recipientRole === Role.TRANSPORT_PARTNER) {
      return true;
    }
    // Vendors / Suppliers responding to B2B Buyers or Demand inquiries
    if (senderRole === Role.VENDOR && (recipientRole === Role.B2B_BUYER || hasDemandContext || hasProductOrAdContext)) {
      return true;
    }
    return false;
  }

  async createOrGetConversation(senderId: string, dto: CreateConversationDto) {
    await this.assertNotSuspended(senderId);

    const sender = await this.prisma.user.findUnique({
      where: { id: senderId },
      select: { id: true, role: true, displayName: true },
    });
    if (!sender) throw new NotFoundException('Sender account not found');

    let resolvedRecipientId = dto.recipientId;
    let resolvedProductId = dto.productId;
    let resolvedDemandId = dto.demandId;
    let resolvedAdId = dto.advertisementId;
    let resolvedType = dto.conversationType;

    // Derive context from advertisement if provided
    if (resolvedAdId) {
      const ad = await this.prisma.advertisement.findUnique({
        where: { id: resolvedAdId },
        include: { vendorProfile: { select: { userId: true } } },
      });
      if (!ad) throw new NotFoundException('Advertisement not found');
      resolvedProductId = resolvedProductId || ad.productId;
      resolvedRecipientId = resolvedRecipientId || ad.vendorProfile.userId;
      resolvedType = resolvedType || ConversationType.PRODUCT_INQUIRY;
    }

    // Derive context from demand (B2BInquiry) if provided
    if (resolvedDemandId) {
      const demand = await this.prisma.b2BInquiry.findUnique({
        where: { id: resolvedDemandId },
      });
      if (!demand) throw new NotFoundException('Demand / purchase request not found');
      if (demand.status !== 'APPROVED_DISPATCHED') {
        throw new ForbiddenException(
          'This wholesale inquiry must be verified and approved by an administrator before direct communication is enabled.',
        );
      }
      resolvedProductId = resolvedProductId || demand.productId;
      if (!resolvedRecipientId) {
        if (demand.userId !== senderId) {
          resolvedRecipientId = demand.userId;
        } else if (demand.vendorProfileId) {
          const vp = await this.prisma.vendorProfile.findUnique({
            where: { id: demand.vendorProfileId },
            select: { userId: true },
          });
          if (vp) resolvedRecipientId = vp.userId;
        }
      }
      resolvedType = resolvedType || ConversationType.DEMAND_INQUIRY;
    }

    // If only productId is provided without recipientId, find the primary vendor for that product
    if (resolvedProductId && !resolvedRecipientId) {
      const activeAd = await this.prisma.advertisement.findFirst({
        where: { productId: resolvedProductId, status: 'ACTIVE' },
        include: { vendorProfile: { select: { userId: true } } },
        orderBy: { price: 'asc' },
      });
      if (activeAd) {
        resolvedRecipientId = activeAd.vendorProfile.userId;
        resolvedAdId = resolvedAdId || activeAd.id;
      }
    }

    if (!resolvedRecipientId) {
      throw new BadRequestException('A valid recipientId, advertisementId, or demandId is required.');
    }

    if (resolvedRecipientId === senderId) {
      throw new BadRequestException('You cannot start a conversation with yourself.');
    }

    const recipient = await this.prisma.user.findUnique({
      where: { id: resolvedRecipientId },
      select: { id: true, role: true, displayName: true, email: true },
    });
    if (!recipient) throw new NotFoundException('Recipient user not found');

    await this.assertNotBlocked(senderId, resolvedRecipientId);

    const allowed = this.canInitiateConversation(
      sender.role,
      recipient.role,
      Boolean(resolvedDemandId),
      Boolean(resolvedProductId || resolvedAdId),
    );
    if (!allowed) {
      throw new ForbiddenException(
        'Direct messaging is restricted to authorized supplier, demander, vendor, and administrator relationships.',
      );
    }

    // Reuse existing conversation with same participants and context if available
    const existing = await this.prisma.conversation.findFirst({
      where: {
        productId: resolvedProductId || null,
        demandId: resolvedDemandId || null,
        advertisementId: resolvedAdId || null,
        AND: [
          { participants: { some: { userId: senderId } } },
          { participants: { some: { userId: resolvedRecipientId } } },
        ],
      },
      include: {
        product: { include: { canonicalUnit: true, category: true } },
        demand: true,
        advertisement: { include: { shop: true, market: true } },
        participants: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.$transaction(async (tx) => {
      const conversation = await tx.conversation.create({
        data: {
          conversationType: resolvedType || ConversationType.PRODUCT_INQUIRY,
          subject: dto.subject?.trim() || null,
          productId: resolvedProductId || null,
          demandId: resolvedDemandId || null,
          advertisementId: resolvedAdId || null,
          participants: {
            create: [
              { userId: senderId, lastReadAt: new Date() },
              { userId: resolvedRecipientId! },
            ],
          },
        },
        include: {
          product: { include: { canonicalUnit: true, category: true } },
          demand: true,
          advertisement: { include: { shop: true, market: true } },
          participants: { include: { user: { select: SAFE_USER_SELECT } } },
        },
      });

      return conversation;
    });
  }

  async listConversations(
    userId: string,
    options?: { search?: string; includeArchived?: boolean },
  ) {
    const participations = await this.prisma.conversationParticipant.findMany({
      where: {
        userId,
        ...(options?.includeArchived ? {} : { archivedAt: null }),
      },
      include: {
        conversation: {
          include: {
            product: { select: { id: true, name: true, slug: true } },
            demand: { select: { id: true, organizationName: true, quantity: true, status: true } },
            advertisement: {
              select: {
                id: true,
                title: true,
                price: true,
                market: { select: { id: true, name: true, slug: true } },
              },
            },
            participants: {
              include: { user: { select: SAFE_USER_SELECT } },
            },
            messages: {
              where: { deletedAt: null },
              orderBy: { createdAt: 'desc' },
              take: 1,
              include: { sender: { select: { id: true, displayName: true } } },
            },
          },
        },
      },
      orderBy: { conversation: { updatedAt: 'desc' } },
    });

    const results = await Promise.all(
      participations.map(async (p) => {
        const unreadCount = await this.prisma.message.count({
          where: {
            conversationId: p.conversationId,
            senderId: { not: userId },
            deletedAt: null,
            ...(p.lastReadAt ? { createdAt: { gt: p.lastReadAt } } : {}),
          },
        });

        const otherParticipants = p.conversation.participants
          .filter((part) => part.userId !== userId)
          .map((part) => part.user);

        return {
          id: p.conversation.id,
          conversationType: p.conversation.conversationType,
          subject: p.conversation.subject,
          product: p.conversation.product,
          demand: p.conversation.demand,
          advertisement: p.conversation.advertisement,
          participants: p.conversation.participants.map((part) => ({
            ...part.user,
            lastReadAt: part.lastReadAt,
          })),
          otherParticipant: otherParticipants[0] || null,
          latestMessage: p.conversation.messages[0] || null,
          unreadCount,
          archivedAt: p.archivedAt,
          lastReadAt: p.lastReadAt,
          updatedAt: p.conversation.updatedAt,
          createdAt: p.conversation.createdAt,
        };
      }),
    );

    if (options?.search && options.search.trim()) {
      const q = options.search.trim().toLowerCase();
      return results.filter((c) => {
        const nameMatch = c.otherParticipant?.displayName?.toLowerCase().includes(q);
        const bizMatch = c.otherParticipant?.vendorProfile?.businessName?.toLowerCase().includes(q);
        const prodMatch = c.product?.name?.toLowerCase().includes(q);
        const adMatch = c.advertisement?.title?.toLowerCase().includes(q);
        const subjMatch = c.subject?.toLowerCase().includes(q);
        const msgMatch = c.latestMessage?.content?.toLowerCase().includes(q);
        return Boolean(nameMatch || bizMatch || prodMatch || adMatch || subjMatch || msgMatch);
      });
    }

    return results;
  }

  async getConversationDetails(conversationId: string, userId: string, userRole?: Role) {
    await this.assertParticipant(conversationId, userId, true, userRole);

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        product: { include: { canonicalUnit: true, category: true } },
        demand: { include: { product: true } },
        advertisement: { include: { shop: true, market: true, vendorProfile: true } },
        participants: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }

  async archiveConversation(conversationId: string, userId: string, archive: boolean) {
    await this.assertParticipant(conversationId, userId);

    return this.prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { archivedAt: archive ? new Date() : null },
    });
  }

  async getTotalUnreadCount(userId: string): Promise<{ unreadCount: number }> {
    const participations = await this.prisma.conversationParticipant.findMany({
      where: { userId, archivedAt: null },
      select: { conversationId: true, lastReadAt: true },
    });

    let total = 0;
    for (const p of participations) {
      const count = await this.prisma.message.count({
        where: {
          conversationId: p.conversationId,
          senderId: { not: userId },
          deletedAt: null,
          ...(p.lastReadAt ? { createdAt: { gt: p.lastReadAt } } : {}),
        },
      });
      total += count;
    }

    return { unreadCount: total };
  }

  async blockUser(blockerId: string, blockedId: string, reason?: string) {
    if (blockerId === blockedId) {
      throw new BadRequestException('You cannot block yourself.');
    }
    const target = await this.prisma.user.findUnique({ where: { id: blockedId }, select: { id: true } });
    if (!target) throw new NotFoundException('User not found');

    return this.prisma.userBlock.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      create: { blockerId, blockedId, reason: reason?.trim() || null },
      update: { reason: reason?.trim() || null },
    });
  }

  async unblockUser(blockerId: string, blockedId: string) {
    await this.prisma.userBlock.deleteMany({
      where: { blockerId, blockedId },
    });
    return { success: true };
  }

  async getBlockedUsers(blockerId: string) {
    return this.prisma.userBlock.findMany({
      where: { blockerId },
      include: { blocked: { select: { id: true, displayName: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
