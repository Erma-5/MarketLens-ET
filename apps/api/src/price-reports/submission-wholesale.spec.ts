import { ForbiddenException, BadRequestException } from '@nestjs/common';
import { PaymentStatus, PaymentVerificationStatus, Role } from '@prisma/client';
import { PriceReportsService } from './price-reports.service';
import { MarketplaceService } from '../marketplace/marketplace.module';
import { ConversationService } from '../messaging/conversation.service';

describe('Price Submission Fees, Exemptions & Paid Wholesale Inquiries', () => {
  const mockAudit: any = { logAction: jest.fn().mockResolvedValue(undefined) };
  const mockEmail: any = { sendTemplatedEmail: jest.fn().mockResolvedValue(undefined) };
  const mockRec: any = { trackBehavior: jest.fn().mockResolvedValue(undefined) };

  describe('PriceReportsService Eligibility & Fee Enforcement', () => {
    it('exempts ADMIN and SUPER_ADMIN from all submission fees', async () => {
      const mockPrisma: any = {
        user: { findUnique: jest.fn().mockResolvedValue({ id: 'adm-1', role: Role.SUPER_ADMIN }) },
        priceReport: { count: jest.fn().mockResolvedValue(5) },
        subscription: { findFirst: jest.fn().mockResolvedValue(null) },
        payment: { findFirst: jest.fn().mockResolvedValue(null) },
      };

      const service = new PriceReportsService(mockPrisma, mockAudit);
      const elig = await service.getSubmissionEligibility('adm-1');

      expect(elig.isExemptAdmin).toBe(true);
      expect(elig.requiresPayment).toBe(false);
      expect(elig.feeAmount).toBe(0);
      expect(elig.canSubmitNow).toBe(true);
    });

    it('grants first-time submitter free submission and requires fee for subsequent non-subscriber reports', async () => {
      const mockPrismaFirst: any = {
        user: { findUnique: jest.fn().mockResolvedValue({ id: 'u1', role: Role.USER }) },
        priceReport: { count: jest.fn().mockResolvedValue(0) },
        subscription: { findFirst: jest.fn().mockResolvedValue(null) },
        payment: { findFirst: jest.fn().mockResolvedValue(null) },
      };
      const serviceFirst = new PriceReportsService(mockPrismaFirst, mockAudit);
      const firstElig = await serviceFirst.getSubmissionEligibility('u1');
      expect(firstElig.isFirstTimeFree).toBe(true);
      expect(firstElig.requiresPayment).toBe(false);

      const mockPrismaSecond: any = {
        user: { findUnique: jest.fn().mockResolvedValue({ id: 'u1', role: Role.USER }) },
        priceReport: { count: jest.fn().mockResolvedValue(1) },
        subscription: { findFirst: jest.fn().mockResolvedValue(null) },
        payment: { findFirst: jest.fn().mockResolvedValue(null) },
      };
      const serviceSecond = new PriceReportsService(mockPrismaSecond, mockAudit);
      const secondElig = await serviceSecond.getSubmissionEligibility('u1');
      expect(secondElig.isFirstTimeFree).toBe(false);
      expect(secondElig.requiresPayment).toBe(true);
      expect(secondElig.canSubmitNow).toBe(false);

      await expect(
        serviceSecond.create('u1', {
          productId: 'p1',
          marketId: 'm1',
          originalPrice: 50,
          originalUnitId: 'u-kg',
          observationDate: new Date().toISOString(),
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('MarketplaceService Paid Wholesale Inquiry & Admin Approval', () => {
    it('does NOT dispatch to vendors on creation and exempts ADMIN from fee', async () => {
      const createInquiry = jest.fn().mockResolvedValue({
        id: 'inq-1',
        productId: 'p1',
        organizationName: 'Admin Org',
        quantity: 100,
        status: 'PENDING_ADMIN_REVIEW',
        paymentStatus: 'ADMIN_EXEMPT',
        product: { id: 'p1', name: 'White Teff' },
      });
      const mockPrisma: any = {
        user: { findUnique: jest.fn().mockResolvedValue({ id: 'adm-1', role: Role.ADMIN, displayName: 'Admin', email: 'a@test.et' }) },
        b2BInquiry: { findFirst: jest.fn().mockResolvedValue(null), create: createInquiry },
        notification: { create: jest.fn().mockResolvedValue({}) },
        advertisement: { findMany: jest.fn() },
      };

      const service = new MarketplaceService(mockPrisma, mockAudit, mockEmail, mockRec);
      const res = await service.createB2BInquiry('adm-1', {
        productId: 'p1',
        quantity: 100,
        organizationName: 'Admin Org',
        contactPhone: '0911223344',
      });

      expect(res.success).toBe(true);
      expect(createInquiry).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: 'PENDING_ADMIN_REVIEW',
            paymentStatus: 'ADMIN_EXEMPT',
          }),
        }),
      );
      expect(mockPrisma.advertisement.findMany).not.toHaveBeenCalled();
    });

    it('rejects non-admin wholesale inquiry without payment reference', async () => {
      const mockPrisma: any = {
        user: { findUnique: jest.fn().mockResolvedValue({ id: 'u1', role: Role.USER, displayName: 'Buyer', email: 'b@test.et' }) },
        b2BInquiry: { findFirst: jest.fn().mockResolvedValue(null) },
      };

      const service = new MarketplaceService(mockPrisma, mockAudit, mockEmail, mockRec);
      await expect(
        service.createB2BInquiry('u1', {
          productId: 'p1',
          quantity: 50,
          organizationName: 'Bekele Hotel',
          contactPhone: '0911223344',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('verifies payment and dispatches lead to vendors ONLY upon admin approval', async () => {
      const mockPaymentUpdate = jest.fn().mockResolvedValue({});
      const mockInquiryUpdate = jest.fn().mockResolvedValue({
        id: 'inq-1',
        userId: 'u1',
        productId: 'p1',
        quantity: 50,
        organizationName: 'Bekele Hotel',
        contactPhone: '0911223344',
        status: 'APPROVED_DISPATCHED',
        product: { id: 'p1', name: 'Tomatoes' },
      });

      const mockPrisma: any = {
        b2BInquiry: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'inq-1',
            userId: 'u1',
            productId: 'p1',
            quantity: 50,
            organizationName: 'Bekele Hotel',
            contactPhone: '0911223344',
            status: 'PENDING_ADMIN_REVIEW',
            paymentId: 'pay-1',
            user: { id: 'u1', role: Role.USER, displayName: 'Buyer', email: 'b@test.et' },
            product: { id: 'p1', name: 'Tomatoes' },
          }),
        },
        $transaction: jest.fn((cb: any) =>
          cb({
            payment: {
              findUnique: jest.fn().mockResolvedValue({
                id: 'pay-1',
                status: PaymentStatus.PENDING,
                verificationStatus: PaymentVerificationStatus.AWAITING_VERIFICATION,
              }),
              update: mockPaymentUpdate,
            },
            b2BInquiry: { update: mockInquiryUpdate },
          }),
        ),
        notification: { create: jest.fn().mockResolvedValue({}) },
        advertisement: {
          findMany: jest.fn().mockResolvedValue([
            {
              vendorProfile: {
                user: { id: 'v1', displayName: 'Vendor 1', email: 'v1@test.et' },
              },
            },
          ]),
        },
      };

      const service = new MarketplaceService(mockPrisma, mockAudit, mockEmail, mockRec);
      const res = await service.reviewB2BInquiry('inq-1', 'adm-1', 'APPROVE');

      expect(res.success).toBe(true);
      expect(mockPaymentUpdate).toHaveBeenCalled();
      expect(mockInquiryUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'APPROVED_DISPATCHED' }),
        }),
      );
      expect(mockEmail.sendTemplatedEmail).toHaveBeenCalledWith(
        expect.objectContaining({ recipientEmail: 'v1@test.et' }),
      );
    });

    it('blocks direct messaging for unapproved B2BInquiry in ConversationService', async () => {
      const mockPrisma: any = {
        user: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'u1',
            messagingSuspended: false,
            role: Role.B2B_BUYER,
            displayName: 'Buyer',
          }),
        },
        b2BInquiry: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'inq-1',
            productId: 'p1',
            userId: 'u1',
            status: 'PENDING_ADMIN_REVIEW',
          }),
        },
      };

      const convService = new ConversationService(mockPrisma);
      await expect(
        convService.createOrGetConversation('u1', { demandId: 'inq-1' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
