import {
  Module,
  Injectable,
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsEnum,
  IsPositive,
  MaxLength,
  IsNotEmpty,
} from 'class-validator';
import { MessageType, OfferStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { EmailService } from '../email/email.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { MessagingModule } from '../messaging/messaging.module';
import { ConversationService } from '../messaging/conversation.service';
import { MessagingGateway } from '../messaging/messaging.gateway';
import { RecommendationService } from '../recommendations/recommendations.module';

export class CreatePurchaseOfferDto {
  @IsString()
  @IsNotEmpty()
  conversationId!: string;

  @IsString()
  @IsNotEmpty()
  productId!: string;

  @IsNumber()
  @IsPositive()
  quantity!: number;

  @IsNumber()
  @IsPositive()
  proposedPrice!: number;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  deliveryLocation?: string;

  @IsOptional()
  @IsString()
  expectedDeliveryDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  deliveryTerms?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  supportingDocUrl?: string;

  @IsOptional()
  @IsString()
  parentOfferId?: string;
}

export enum OfferResponseAction {
  ACCEPT = 'ACCEPT',
  REJECT = 'REJECT',
  COUNTER = 'COUNTER',
  REQUEST_INFO = 'REQUEST_INFO',
  ATTACH_CONTRACT = 'ATTACH_CONTRACT',
}

export class RespondPurchaseOfferDto {
  @IsEnum(OfferResponseAction)
  action!: OfferResponseAction;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  responseNote?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  counterPrice?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  counterQuantity?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  counterDeliveryTerms?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  contractDocUrl?: string;
}

@Injectable()
export class PurchaseOfferService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly emailService: EmailService,
    private readonly conversationService: ConversationService,
    private readonly gateway: MessagingGateway,
    @Optional() private readonly recommendationService?: RecommendationService,
  ) {}

  async createOffer(senderId: string, dto: CreatePurchaseOfferDto) {
    await this.conversationService.assertNotSuspended(senderId);
    await this.conversationService.assertParticipant(dto.conversationId, senderId);

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: dto.conversationId },
      include: {
        participants: {
          include: { user: { select: { id: true, displayName: true, email: true } } },
        },
      },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');

    const recipient = conversation.participants.find((p) => p.userId !== senderId);
    if (!recipient) {
      throw new BadRequestException('Conversation does not have a valid recipient for an offer.');
    }

    await this.conversationService.assertNotBlocked(senderId, recipient.userId);

    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      select: { id: true, name: true },
    });
    if (!product) throw new NotFoundException('Product not found');

    const sender = conversation.participants.find((p) => p.userId === senderId)?.user;

    const result = await this.prisma.$transaction(async (tx) => {
      const offer = await tx.purchaseOffer.create({
        data: {
          conversationId: dto.conversationId,
          senderId,
          recipientId: recipient.userId,
          productId: dto.productId,
          quantity: dto.quantity,
          proposedPrice: dto.proposedPrice,
          currency: dto.currency || 'ETB',
          deliveryLocation: dto.deliveryLocation?.trim() || null,
          expectedDeliveryDate: dto.expectedDeliveryDate ? new Date(dto.expectedDeliveryDate) : null,
          deliveryTerms: dto.deliveryTerms?.trim() || null,
          supportingDocUrl: dto.supportingDocUrl || null,
          parentOfferId: dto.parentOfferId || null,
          status: OfferStatus.PENDING,
        },
        include: {
          product: { select: { id: true, name: true } },
          sender: { select: { id: true, displayName: true, role: true } },
          recipient: { select: { id: true, displayName: true, role: true } },
        },
      });

      const msg = await tx.message.create({
        data: {
          conversationId: dto.conversationId,
          senderId,
          messageType: MessageType.OFFER,
          content: `Purchase Proposal (Non-binding Draft): ${dto.quantity} units of ${product.name} at ${dto.proposedPrice} ${dto.currency || 'ETB'}${dto.deliveryLocation ? ` • Delivery: ${dto.deliveryLocation}` : ''}`,
          attachmentUrl: dto.supportingDocUrl || null,
        },
        include: {
          sender: { select: { id: true, displayName: true, role: true } },
        },
      });

      await tx.conversation.update({
        where: { id: dto.conversationId },
        data: { updatedAt: new Date() },
      });

      return { offer, msg };
    });

    await this.auditService.logAction({
      actorId: senderId,
      action: 'PURCHASE_OFFER_CREATED',
      entityType: 'PURCHASE_OFFER',
      entityId: result.offer.id,
      metadata: {
        conversationId: dto.conversationId,
        productId: dto.productId,
        quantity: dto.quantity,
        proposedPrice: dto.proposedPrice,
      },
    });

    this.gateway.emitToConversation(dto.conversationId, 'offer:updated', result.offer);
    this.gateway.emitToConversation(dto.conversationId, 'message:new', result.msg);
    this.gateway.emitToUser(recipient.userId, 'offer:updated', result.offer);

    if (this.recommendationService) {
      this.recommendationService
        .trackBehavior(senderId, {
          eventType: 'OFFER_SENT',
          productId: dto.productId,
        })
        .catch(() => {});
    }

    await this.prisma.notification.create({
      data: {
        userId: recipient.userId,
        type: 'OFFER_UPDATE',
        title: `New Purchase Proposal for ${product.name}`,
        message: `${sender?.displayName || 'Buyer'} proposed ${dto.quantity} units at ${dto.proposedPrice} ${dto.currency || 'ETB'}.`,
        link: `/messages/${dto.conversationId}`,
      },
    });

    if (recipient.user?.email) {
      await this.emailService.sendTemplatedEmail({
        userId: recipient.userId,
        recipientEmail: recipient.user.email,
        notificationType: 'OFFER_UPDATE',
        subject: `New Purchase Proposal: ${product.name} (${dto.proposedPrice} ${dto.currency || 'ETB'})`,
        dedupKey: `offer:${result.offer.id}`,
        template: {
          recipientName: recipient.user.displayName,
          title: 'New Purchase Proposal Received',
          bodyParagraphs: [
            `${sender?.displayName || 'A buyer'} submitted a structured purchase proposal for ${product.name}.`,
            'Note: Proposals are non-binding until formally accepted and executed.',
          ],
          highlightBox: [
            { label: 'Product', value: product.name },
            { label: 'Quantity', value: String(dto.quantity) },
            { label: 'Proposed Price', value: `${dto.proposedPrice} ${dto.currency || 'ETB'}` },
            { label: 'Delivery Location', value: dto.deliveryLocation || 'To be confirmed' },
          ],
          ctaLabel: 'Review Proposal',
          ctaUrl: `/messages/${dto.conversationId}`,
        },
      });
    }

    return result.offer;
  }

  async getConversationOffers(conversationId: string, userId: string) {
    await this.conversationService.assertParticipant(conversationId, userId);

    return this.prisma.purchaseOffer.findMany({
      where: { conversationId },
      include: {
        product: { select: { id: true, name: true, canonicalUnit: true } },
        sender: { select: { id: true, displayName: true, role: true } },
        recipient: { select: { id: true, displayName: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async respondToOffer(offerId: string, responderId: string, dto: RespondPurchaseOfferDto) {
    const offer = await this.prisma.purchaseOffer.findUnique({
      where: { id: offerId },
      include: {
        product: { select: { id: true, name: true } },
        sender: { select: { id: true, displayName: true, email: true } },
        recipient: { select: { id: true, displayName: true, email: true } },
      },
    });

    if (!offer) throw new NotFoundException('Purchase offer not found');

    await this.conversationService.assertParticipant(offer.conversationId, responderId);

    // Authorization: only the offer recipient can accept, reject, counter, or request info.
    if (dto.action !== OfferResponseAction.ATTACH_CONTRACT && offer.recipientId !== responderId) {
      throw new ForbiddenException('Only the designated offer recipient can accept, reject, or counter this proposal.');
    }

    if (
      dto.action === OfferResponseAction.ATTACH_CONTRACT &&
      offer.senderId !== responderId &&
      offer.recipientId !== responderId
    ) {
      throw new ForbiddenException('Only parties to this offer can attach a contract document.');
    }

    if (dto.action === OfferResponseAction.COUNTER && !dto.counterPrice) {
      throw new BadRequestException('counterPrice is required when submitting a counteroffer.');
    }

    if (dto.action === OfferResponseAction.ATTACH_CONTRACT && !dto.contractDocUrl) {
      throw new BadRequestException('contractDocUrl is required to attach a contract.');
    }

    const responderName =
      responderId === offer.recipientId ? offer.recipient.displayName : offer.sender.displayName;
    const notifyTarget = responderId === offer.recipientId ? offer.sender : offer.recipient;

    const result = await this.prisma.$transaction(async (tx) => {
      let updatedOffer: any;
      let counterOffer: any = null;
      let msgType: MessageType = MessageType.OFFER;
      let msgContent = '';

      if (dto.action === OfferResponseAction.ACCEPT) {
        updatedOffer = await tx.purchaseOffer.update({
          where: { id: offerId },
          data: {
            status: OfferStatus.ACCEPTED,
            responseNote: dto.responseNote?.trim() || 'Offer accepted.',
            respondedById: responderId,
            respondedAt: new Date(),
          },
          include: {
            product: { select: { id: true, name: true } },
            sender: { select: { id: true, displayName: true, role: true } },
            recipient: { select: { id: true, displayName: true, role: true } },
          },
        });
        msgContent = `Offer Accepted for ${offer.product.name} (${offer.quantity} units at ${offer.proposedPrice} ${offer.currency}). Proceed to upload/execute formal contract if required.`;
      } else if (dto.action === OfferResponseAction.REJECT) {
        updatedOffer = await tx.purchaseOffer.update({
          where: { id: offerId },
          data: {
            status: OfferStatus.REJECTED,
            responseNote: dto.responseNote?.trim() || 'Offer declined.',
            respondedById: responderId,
            respondedAt: new Date(),
          },
          include: {
            product: { select: { id: true, name: true } },
            sender: { select: { id: true, displayName: true, role: true } },
            recipient: { select: { id: true, displayName: true, role: true } },
          },
        });
        msgContent = `Offer Declined for ${offer.product.name}.${dto.responseNote ? ` Note: ${dto.responseNote}` : ''}`;
      } else if (dto.action === OfferResponseAction.REQUEST_INFO) {
        updatedOffer = await tx.purchaseOffer.update({
          where: { id: offerId },
          data: {
            status: OfferStatus.INFO_REQUESTED,
            responseNote: dto.responseNote?.trim() || 'Additional information requested.',
            respondedById: responderId,
            respondedAt: new Date(),
          },
          include: {
            product: { select: { id: true, name: true } },
            sender: { select: { id: true, displayName: true, role: true } },
            recipient: { select: { id: true, displayName: true, role: true } },
          },
        });
        msgContent = `Additional Information Requested on ${offer.product.name} proposal: ${dto.responseNote || 'Please clarify delivery or quality specifications.'}`;
      } else if (dto.action === OfferResponseAction.ATTACH_CONTRACT) {
        if (!dto.contractDocUrl) {
          throw new BadRequestException('contractDocUrl is required to attach a contract.');
        }
        msgType = MessageType.CONTRACT;
        updatedOffer = await tx.purchaseOffer.update({
          where: { id: offerId },
          data: {
            status: OfferStatus.CONTRACT_UPLOADED,
            contractDocUrl: dto.contractDocUrl,
            responseNote: dto.responseNote?.trim() || 'Contract document attached.',
            respondedById: responderId,
            respondedAt: new Date(),
          },
          include: {
            product: { select: { id: true, name: true } },
            sender: { select: { id: true, displayName: true, role: true } },
            recipient: { select: { id: true, displayName: true, role: true } },
          },
        });
        msgContent = `Contract Document Uploaded for ${offer.product.name}. Please review the attached agreement.`;
      } else {
        // COUNTEROFFER
        if (!dto.counterPrice) {
          throw new BadRequestException('counterPrice is required when submitting a counteroffer.');
        }
        msgType = MessageType.COUNTEROFFER;
        updatedOffer = await tx.purchaseOffer.update({
          where: { id: offerId },
          data: {
            status: OfferStatus.COUNTERED,
            responseNote: dto.responseNote?.trim() || 'Counteroffer submitted.',
            respondedById: responderId,
            respondedAt: new Date(),
          },
        });

        counterOffer = await tx.purchaseOffer.create({
          data: {
            conversationId: offer.conversationId,
            senderId: responderId,
            recipientId: offer.senderId,
            productId: offer.productId,
            quantity: dto.counterQuantity || offer.quantity,
            proposedPrice: dto.counterPrice,
            currency: offer.currency,
            deliveryLocation: offer.deliveryLocation,
            expectedDeliveryDate: offer.expectedDeliveryDate,
            deliveryTerms: dto.counterDeliveryTerms?.trim() || offer.deliveryTerms,
            parentOfferId: offer.id,
            status: OfferStatus.PENDING,
          },
          include: {
            product: { select: { id: true, name: true } },
            sender: { select: { id: true, displayName: true, role: true } },
            recipient: { select: { id: true, displayName: true, role: true } },
          },
        });
        msgContent = `Counteroffer Submitted for ${offer.product.name}: ${dto.counterQuantity || offer.quantity} units at ${dto.counterPrice} ${offer.currency}.${dto.responseNote ? ` Note: ${dto.responseNote}` : ''}`;
      }

      const msg = await tx.message.create({
        data: {
          conversationId: offer.conversationId,
          senderId: responderId,
          messageType: msgType,
          content: msgContent,
          attachmentUrl: dto.contractDocUrl || null,
        },
        include: {
          sender: { select: { id: true, displayName: true, role: true } },
        },
      });

      await tx.conversation.update({
        where: { id: offer.conversationId },
        data: { updatedAt: new Date() },
      });

      return { offer: counterOffer || updatedOffer, msg };
    });

    await this.auditService.logAction({
      actorId: responderId,
      action: `PURCHASE_OFFER_${dto.action}`,
      entityType: 'PURCHASE_OFFER',
      entityId: offerId,
      metadata: {
        conversationId: offer.conversationId,
        action: dto.action,
        counterPrice: dto.counterPrice,
      },
    });

    this.gateway.emitToConversation(offer.conversationId, 'offer:updated', result.offer);
    this.gateway.emitToConversation(offer.conversationId, 'message:new', result.msg);
    this.gateway.emitToUser(notifyTarget.id, 'offer:updated', result.offer);

    const notifCategory =
      dto.action === OfferResponseAction.ATTACH_CONTRACT ? 'CONTRACT_UPDATE' : 'OFFER_UPDATE';

    await this.prisma.notification.create({
      data: {
        userId: notifyTarget.id,
        type: notifCategory,
        title: `Proposal ${dto.action.replace('_', ' ')}: ${offer.product.name}`,
        message: `${responderName} responded to the proposal for ${offer.product.name}.`,
        link: `/messages/${offer.conversationId}`,
      },
    });

    if (notifyTarget.email) {
      await this.emailService.sendTemplatedEmail({
        userId: notifyTarget.id,
        recipientEmail: notifyTarget.email,
        notificationType: notifCategory,
        subject: `Proposal Update (${dto.action}): ${offer.product.name}`,
        dedupKey: `offer-resp:${offerId}:${dto.action}`,
        template: {
          recipientName: notifyTarget.displayName,
          title: `Purchase Proposal Update: ${dto.action.replace('_', ' ')}`,
          bodyParagraphs: [
            `${responderName} updated the proposal for ${offer.product.name}.`,
            dto.responseNote ? `Details: ${dto.responseNote}` : 'View the full proposal history in your MarketLens ET conversation.',
          ],
          ctaLabel: 'View Conversation & History',
          ctaUrl: `/messages/${offer.conversationId}`,
        },
      });
    }

    return result.offer;
  }
}

@ApiTags('Purchase Offers & Negotiation')
@ApiBearerAuth()
@Controller('offers')
export class PurchaseOfferController {
  constructor(private readonly offerService: PurchaseOfferService) {}

  @Post()
  @ApiOperation({ summary: 'Send a structured purchase proposal inside a conversation' })
  async createOffer(
    @CurrentUser('id') userId: string,
    @Body() dto: CreatePurchaseOfferDto,
  ) {
    return this.offerService.createOffer(userId, dto);
  }

  @Get('conversation/:conversationId')
  @ApiOperation({ summary: 'Get proposal and counteroffer history for a conversation' })
  async getConversationOffers(
    @Param('conversationId') conversationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.offerService.getConversationOffers(conversationId, userId);
  }

  @Patch(':id/respond')
  @ApiOperation({ summary: 'Accept, reject, counter, request info, or attach contract on an offer' })
  async respondToOffer(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: RespondPurchaseOfferDto,
  ) {
    return this.offerService.respondToOffer(id, userId, dto);
  }
}

@Module({
  imports: [MessagingModule],
  controllers: [PurchaseOfferController],
  providers: [PurchaseOfferService, PrismaService],
  exports: [PurchaseOfferService],
})
export class PurchaseOfferModule {}
