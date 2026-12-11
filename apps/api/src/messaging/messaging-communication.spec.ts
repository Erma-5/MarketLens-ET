import { ForbiddenException, BadRequestException } from '@nestjs/common';
import { EmailDeliveryStatus, OfferStatus, Role } from '@prisma/client';
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';
import { EmailService } from '../email/email.service';
import {
  PurchaseOfferService,
  OfferResponseAction,
} from '../purchase-offers/purchase-offers.module';
import { AdminNotificationsService } from '../communication-admin/admin-notifications.service';
import { TargetGroupType, DeliveryChannel, NotificationPriority } from '@prisma/client';

describe('Messaging, Offers, and Email Communication Suite', () => {
  describe('ConversationService', () => {
    it('allows a demander (USER) to initiate a product conversation with a VENDOR', async () => {
      const mockPrisma: any = {
        user: {
          findUnique: jest
            .fn()
            .mockResolvedValueOnce({ id: 'u1', messagingSuspended: false })
            .mockResolvedValueOnce({ id: 'u1', role: Role.USER, displayName: 'Demander' })
            .mockResolvedValueOnce({
              id: 'v1',
              role: Role.VENDOR,
              displayName: 'Supplier',
              email: 'supplier@test.et',
            }),
        },
        advertisement: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'ad1',
            productId: 'p1',
            vendorProfile: { userId: 'v1' },
          }),
        },
        userBlock: { findFirst: jest.fn().mockResolvedValue(null) },
        conversation: {
          findFirst: jest.fn().mockResolvedValue(null),
          create: jest.fn().mockResolvedValue({ id: 'conv-1', productId: 'p1' }),
        },
        $transaction: jest.fn((cb: any) =>
          cb({
            conversation: {
              create: jest.fn().mockResolvedValue({ id: 'conv-1', productId: 'p1' }),
            },
          }),
        ),
      };

      const service = new ConversationService(mockPrisma);
      const conv = await service.createOrGetConversation('u1', { advertisementId: 'ad1' });
      expect(conv).toEqual({ id: 'conv-1', productId: 'p1' });
    });

    it('blocks unauthorized regular USER-to-USER conversations without context', async () => {
      const mockPrisma: any = {
        user: {
          findUnique: jest
            .fn()
            .mockResolvedValueOnce({ id: 'u1', messagingSuspended: false })
            .mockResolvedValueOnce({ id: 'u1', role: Role.USER, displayName: 'User 1' })
            .mockResolvedValueOnce({
              id: 'u2',
              role: Role.USER,
              displayName: 'User 2',
              email: 'u2@test.et',
            }),
        },
        userBlock: { findFirst: jest.fn().mockResolvedValue(null) },
      };

      const service = new ConversationService(mockPrisma);
      await expect(
        service.createOrGetConversation('u1', { recipientId: 'u2' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('denies access when an unauthorized user tries to access a private conversation', async () => {
      const mockPrisma: any = {
        conversationParticipant: { findUnique: jest.fn().mockResolvedValue(null) },
      };
      const service = new ConversationService(mockPrisma);
      await expect(service.assertParticipant('conv-1', 'intruder-1')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('MessageService', () => {
    it('saves message, broadcasts over WebSocket, and triggers email notification', async () => {
      const createdMsg = {
        id: 'm1',
        conversationId: 'conv-1',
        senderId: 'u1',
        content: 'Hello supplier, is 50kg available?',
        createdAt: new Date(),
      };
      const mockPrisma: any = {
        conversation: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'conv-1',
            conversationType: 'PRODUCT_INQUIRY',
            product: { id: 'p1', name: 'Tomatoes' },
            participants: [
              { userId: 'u1', user: { id: 'u1', displayName: 'Buyer', email: 'b@test.et' } },
              { userId: 'v1', user: { id: 'v1', displayName: 'Vendor', email: 'v@test.et' } },
            ],
          }),
        },
        notification: { create: jest.fn().mockResolvedValue({ id: 'n1' }) },
        $transaction: jest.fn((cb: any) =>
          cb({
            message: { create: jest.fn().mockResolvedValue(createdMsg) },
            conversation: { update: jest.fn() },
            conversationParticipant: { update: jest.fn() },
          }),
        ),
      };
      const mockConvService: any = {
        assertNotSuspended: jest.fn().mockResolvedValue(undefined),
        assertParticipant: jest.fn().mockResolvedValue({ id: 'cp1' }),
        assertNotBlocked: jest.fn().mockResolvedValue(undefined),
      };
      const mockEmailService: any = {
        sendTemplatedEmail: jest.fn().mockResolvedValue({ status: 'SENT' }),
      };
      const mockGateway: any = {
        emitToConversation: jest.fn(),
        emitToUser: jest.fn(),
      };
      const mockAudit: any = { logAction: jest.fn() };

      const msgService = new MessageService(
        mockPrisma,
        mockAudit,
        mockEmailService,
        mockConvService,
        mockGateway,
      );

      const res = await msgService.sendMessage('conv-1', 'u1', {
        content: 'Hello supplier, is 50kg available?',
      });

      expect(res.id).toBe('m1');
      expect(mockGateway.emitToConversation).toHaveBeenCalledWith(
        'conv-1',
        'message:new',
        createdMsg,
      );
      expect(mockEmailService.sendTemplatedEmail).toHaveBeenCalledTimes(1);
    });
  });

  describe('EmailService', () => {
    it('skips non-essential emails when user opted out, and handles failed delivery safely', async () => {
      const mockPrisma: any = {
        user: {
          findUnique: jest.fn().mockResolvedValue({
            emailAlerts: true,
            emailPrefNewMessage: false,
            emailPrefOfferUpdates: true,
            emailPrefListings: true,
            emailPrefAnnouncements: true,
          }),
        },
        emailNotification: {
          findFirst: jest.fn().mockResolvedValue(null),
          create: jest.fn().mockImplementation(({ data }) => ({ id: 'e1', ...data })),
          update: jest.fn().mockImplementation(({ data }) => ({ id: 'e1', ...data })),
        },
      };

      const emailService = new EmailService(mockPrisma);

      const skipped = await emailService.sendTemplatedEmail({
        userId: 'u1',
        recipientEmail: 'u1@test.et',
        notificationType: 'NEW_MESSAGE',
        subject: 'New Message',
        template: {
          recipientName: 'User 1',
          title: 'New Message',
          bodyParagraphs: ['Hi'],
        },
      });
      expect(skipped.status).toBe(EmailDeliveryStatus.SKIPPED_PREFERENCE);

      // Essential security email should attempt dispatch and safely record FAILED if no API key
      delete process.env.RESEND_API_KEY;
      const failed = await emailService.sendTemplatedEmail({
        userId: 'u1',
        recipientEmail: 'u1@test.et',
        notificationType: 'SECURITY_ALERT',
        subject: 'Security Alert',
        template: {
          recipientName: 'User 1',
          title: 'Security Alert',
          bodyParagraphs: ['Alert'],
        },
      });
      expect(failed.status).toBe(EmailDeliveryStatus.FAILED);
    });
  });

  describe('PurchaseOfferService', () => {
    it('prevents unauthorized users from accepting or modifying another user offer', async () => {
      const mockPrisma: any = {
        purchaseOffer: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'offer-1',
            conversationId: 'conv-1',
            senderId: 'buyer-1',
            recipientId: 'vendor-1',
            productId: 'p1',
            quantity: 50,
            proposedPrice: 45,
            currency: 'ETB',
            status: OfferStatus.PENDING,
            product: { id: 'p1', name: 'Tomatoes' },
            sender: { id: 'buyer-1', displayName: 'Buyer', email: 'b@test.et' },
            recipient: { id: 'vendor-1', displayName: 'Vendor', email: 'v@test.et' },
          }),
        },
      };
      const mockConvService: any = {
        assertParticipant: jest.fn().mockResolvedValue({ id: 'cp1' }),
      };

      const offerService = new PurchaseOfferService(
        mockPrisma,
        { logAction: jest.fn() } as any,
        { sendTemplatedEmail: jest.fn() } as any,
        mockConvService,
        { emitToConversation: jest.fn(), emitToUser: jest.fn() } as any,
      );

      await expect(
        offerService.respondToOffer('offer-1', 'buyer-1', {
          action: OfferResponseAction.ACCEPT,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects counteroffer without counterPrice', async () => {
      const mockPrisma: any = {
        purchaseOffer: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'offer-1',
            conversationId: 'conv-1',
            senderId: 'buyer-1',
            recipientId: 'vendor-1',
            productId: 'p1',
            quantity: 50,
            proposedPrice: 45,
            currency: 'ETB',
            status: OfferStatus.PENDING,
            product: { id: 'p1', name: 'Tomatoes' },
            sender: { id: 'buyer-1', displayName: 'Buyer', email: 'b@test.et' },
            recipient: { id: 'vendor-1', displayName: 'Vendor', email: 'v@test.et' },
          }),
        },
      };

      const offerService = new PurchaseOfferService(
        mockPrisma,
        { logAction: jest.fn() } as any,
        { sendTemplatedEmail: jest.fn() } as any,
        { assertParticipant: jest.fn().mockResolvedValue({ id: 'cp1' }) } as any,
        { emitToConversation: jest.fn(), emitToUser: jest.fn() } as any,
      );

      await expect(
        offerService.respondToOffer('offer-1', 'vendor-1', {
          action: OfferResponseAction.COUNTER,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('AdminNotificationsService (Targeted Campaigns)', () => {
    it('enforces strict separation between DEMANDERS_ONLY and SUPPLIERS_ONLY', async () => {
      const findManyMock = jest.fn().mockResolvedValue([
        { id: 'u-demander', displayName: 'Buyer', email: 'b@test.et', role: Role.B2B_BUYER, vendorProfile: null },
      ]);
      const mockPrisma: any = {
        user: { findMany: findManyMock },
      };

      const service = new AdminNotificationsService(
        mockPrisma,
        { logAction: jest.fn() } as any,
        { sendTemplatedEmail: jest.fn() } as any,
        { emitToUser: jest.fn() } as any,
      );

      await service.resolveEligibleRecipients({ targetGroup: TargetGroupType.DEMANDERS_ONLY });
      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            role: { in: [Role.USER, Role.B2B_BUYER] },
            vendorProfile: { is: null },
          }),
        }),
      );

      await service.resolveEligibleRecipients({ targetGroup: TargetGroupType.SUPPLIERS_ONLY });
      expect(findManyMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ role: Role.VENDOR }, { vendorProfile: { isNot: null } }],
          }),
        }),
      );
    });

    it('prevents duplicate identical campaigns within 2 minutes', async () => {
      const mockPrisma: any = {
        user: {
          findMany: jest.fn().mockResolvedValue([
            { id: 'u1', displayName: 'User 1', email: 'u1@test.et', role: Role.USER, vendorProfile: null },
          ]),
        },
        adminNotificationCampaign: {
          findFirst: jest.fn().mockResolvedValue({ id: 'existing-camp-1' }),
        },
      };

      const service = new AdminNotificationsService(
        mockPrisma,
        { logAction: jest.fn() } as any,
        { sendTemplatedEmail: jest.fn() } as any,
        { emitToUser: jest.fn() } as any,
      );

      await expect(
        service.createCampaign('admin-1', {
          title: 'System Maintenance',
          message: 'Maintenance at midnight',
          targetGroup: TargetGroupType.ALL_USERS,
          deliveryChannel: DeliveryChannel.BOTH,
          priority: NotificationPriority.IMPORTANT,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
