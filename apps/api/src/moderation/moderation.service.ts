import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ModerateReportDto } from './dto/moderate-report.dto';
import { ReportStatus, AccountStatus, VendorStatus, Role } from '@prisma/client';

@Injectable()
export class ModerationService {
  private readonly logger = new Logger(ModerationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) { }

  async getPendingReports(limit: number = 50) {
    const reports = await this.prisma.priceReport.findMany({
      where: {
        status: { in: [ReportStatus.PENDING, ReportStatus.NEEDS_CORRECTION] },
      },
      take: Math.min(limit, 100),
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, name: true, slug: true, canonicalUnit: true } },
        market: { select: { id: true, name: true, city: true } },
        originalUnit: true,
        normalizedUnit: true,
        contributor: { select: { id: true, displayName: true, email: true } },
      },
    });

    return reports.map((r) => ({
      ...r,
      originalPrice: Number(r.originalPrice),
      normalizedPrice: r.normalizedPrice ? Number(r.normalizedPrice) : null,
      quantity: Number(r.quantity),
    }));
  }

  async getAllReports(status?: ReportStatus, limit: number = 50) {
    const where: any = { isDeleted: false };
    if (status) {
      where.status = status;
    }
    const reports = await this.prisma.priceReport.findMany({
      where,
      take: Math.min(limit, 200),
      orderBy: { updatedAt: 'desc' },
      include: {
        product: { select: { id: true, name: true, slug: true, canonicalUnit: true } },
        market: { select: { id: true, name: true, city: true } },
        originalUnit: true,
        normalizedUnit: true,
        contributor: { select: { id: true, displayName: true, email: true } },
        moderatedBy: { select: { id: true, displayName: true } },
        deletedBy: { select: { id: true, displayName: true } },
      },
    });

    return reports.map((r) => ({
      ...r,
      originalPrice: Number(r.originalPrice),
      normalizedPrice: r.normalizedPrice ? Number(r.normalizedPrice) : null,
      quantity: Number(r.quantity),
    }));
  }

  async moderateReport(id: string, moderatorId: string, dto: ModerateReportDto) {
    const report = await this.prisma.priceReport.findUnique({
      where: { id },
      include: { product: true, market: true },
    });

    if (!report) {
      throw new NotFoundException(`Price report with ID "${id}" was not found`);
    }

    if (
      (dto.status === ReportStatus.REJECTED || dto.status === ReportStatus.NEEDS_CORRECTION) &&
      (!dto.moderationReason || dto.moderationReason.trim().length === 0)
    ) {
      throw new BadRequestException('A reason must be provided when rejecting or requesting correction of a report');
    }

    const previousStatus = report.status;

    const updated = await this.prisma.priceReport.update({
      where: { id },
      data: {
        status: dto.status,
        moderationReason: dto.moderationReason ? dto.moderationReason.trim() : null,
        moderatedById: moderatorId,
        moderatedAt: new Date(),
        // If approving or re-moderating a previously deleted item, clear deletion
        ...(dto.status === ReportStatus.APPROVED && { isDeleted: false, deletedAt: null, deletedById: null }),
      },
      include: {
        product: true,
        market: true,
        contributor: { select: { id: true, displayName: true, email: true } },
        moderatedBy: { select: { id: true, displayName: true } },
      },
    });

    await this.auditService.logAction({
      actorId: moderatorId,
      action: `REPORT_MODERATED_${dto.status}`,
      entityType: 'PRICE_REPORT',
      entityId: id,
      metadata: {
        previousStatus,
        newStatus: dto.status,
        reason: dto.moderationReason,
        productId: report.productId,
        marketId: report.marketId,
      },
    });

    this.logger.log(`Report ${id} moderated from ${previousStatus} to ${dto.status} by ${moderatorId}`);

    return {
      ...updated,
      originalPrice: Number(updated.originalPrice),
      normalizedPrice: updated.normalizedPrice ? Number(updated.normalizedPrice) : null,
      quantity: Number(updated.quantity),
    };
  }

  async deleteReport(id: string, adminId: string, reason: string) {
    const report = await this.prisma.priceReport.findUnique({ where: { id } });
    if (!report) {
      throw new NotFoundException(`Price report with ID "${id}" was not found`);
    }

    const updated = await this.prisma.priceReport.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedById: adminId,
        moderationReason: reason ? `[DELETED] ${reason}` : report.moderationReason,
      },
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'REPORT_SOFT_DELETED',
      entityType: 'PRICE_REPORT',
      entityId: id,
      metadata: {
        reason,
        previousStatus: report.status,
      },
    });

    return { success: true, message: 'Report soft-deleted successfully', id };
  }

  async restoreReport(id: string, adminId: string) {
    const report = await this.prisma.priceReport.findUnique({ where: { id } });
    if (!report) {
      throw new NotFoundException(`Price report with ID "${id}" was not found`);
    }

    const updated = await this.prisma.priceReport.update({
      where: { id },
      data: {
        isDeleted: false,
        deletedAt: null,
        deletedById: null,
      },
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'REPORT_RESTORED',
      entityType: 'PRICE_REPORT',
      entityId: id,
    });

    return { success: true, message: 'Report restored successfully', id };
  }

  async getAuditLogs(limit: number = 50) {
    return this.auditService.getRecentAuditLogs(limit);
  }

  async getRegisteredUsers(adminId: string, limit: number = 100) {
    const users = await this.prisma.user.findMany({
      take: Math.min(limit, 200),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        displayName: true,
        email: true,
        role: true,
        accountStatus: true,
        mapLink: true,
        profileCompleted: true,
        createdAt: true,
        vendorProfile: {
          select: {
            id: true,
            businessName: true,
            contactPhone: true,
            address1: true,
            address2: true,
            mapLink: true,
            verificationStatus: true,
            rejectionReason: true,
            advertisements: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                title: true,
                price: true,
                previousPrice: true,
                availableQuantity: true,
                stockType: true,
                tradeName: true,
                address: true,
                qualityGrade: true,
                customQualityLabel: true,
                condition: true,
                status: true,
                promotionStatus: true,
                product: {
                  select: {
                    name: true,
                    category: { select: { name: true } },
                  },
                },
                market: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    const unreadRegistrationAlerts = await this.prisma.notification.count({
      where: {
        userId: adminId,
        type: 'ADMIN_USER_REGISTRATION',
        isRead: false,
      },
    });

    return { users, unreadRegistrationAlerts };
  }

  async markRegistrationAlertsRead(adminId: string) {
    await this.prisma.notification.updateMany({
      where: {
        userId: adminId,
        type: 'ADMIN_USER_REGISTRATION',
        isRead: false,
      },
      data: { isRead: true },
    });
    return { success: true };
  }

  async updateVendorAddress(
    userId: string,
    adminId: string,
    body: { address1?: string; address2?: string },
  ) {
    const profile = await this.prisma.vendorProfile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new NotFoundException('Vendor profile not found for this user.');
    }

    const nextAddress1 = body.address1 !== undefined ? body.address1.trim() : profile.address1;
    const nextAddress2 = body.address2 !== undefined ? body.address2.trim() || null : profile.address2;

    if (!nextAddress1) {
      throw new BadRequestException('Primary address cannot be empty.');
    }

    const updated = await this.prisma.vendorProfile.update({
      where: { userId },
      data: {
        address1: nextAddress1,
        address2: nextAddress2,
      },
    });

    // Update picklist entries if spelling was corrected
    if (profile.address1 && profile.address1 !== nextAddress1) {
      await this.prisma.savedAddress.updateMany({
        where: { label: profile.address1, isCustom: true },
        data: { label: nextAddress1 },
      }).catch(async () => {
        await this.prisma.savedAddress.upsert({
          where: { label: nextAddress1 },
          update: {},
          create: { label: nextAddress1, isCustom: true, createdById: adminId },
        });
      });
    }
    if (nextAddress2) {
      await this.prisma.savedAddress.upsert({
        where: { label: nextAddress2 },
        update: {},
        create: { label: nextAddress2, isCustom: true, createdById: adminId },
      });
    }

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_VENDOR_ADDRESS_UPDATED',
      entityType: 'VENDOR_PROFILE',
      entityId: profile.id,
      metadata: {
        userId,
        previousAddress1: profile.address1,
        newAddress1: nextAddress1,
        previousAddress2: profile.address2,
        newAddress2: nextAddress2,
      },
    });

    return updated;
  }

  async updateRegisteredUserFullInfo(
    userId: string,
    adminId: string,
    body: {
      displayName?: string;
      email?: string;
      role?: Role;
      mapLink?: string;
      businessName?: string;
      contactPhone?: string;
      address1?: string;
      address2?: string;
      products?: Array<{ adId: string; categoryName?: string }>;
    },
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { vendorProfile: true },
    });
    if (!user) throw new NotFoundException('Registered user not found.');

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(body.displayName?.trim() ? { displayName: body.displayName.trim() } : {}),
        ...(body.email?.trim() ? { email: body.email.toLowerCase().trim() } : {}),
        ...(body.role ? { role: body.role } : {}),
        ...(body.mapLink !== undefined ? { mapLink: body.mapLink.trim() || null } : {}),
      },
      select: { id: true, displayName: true, email: true, role: true, mapLink: true },
    });

    if (user.vendorProfile) {
      await this.prisma.vendorProfile.update({
        where: { userId },
        data: {
          ...(body.businessName?.trim() ? { businessName: body.businessName.trim() } : {}),
          ...(body.contactPhone?.trim() ? { contactPhone: body.contactPhone.trim() } : {}),
          ...(body.address1 !== undefined ? { address1: body.address1.trim() || null } : {}),
          ...(body.address2 !== undefined ? { address2: body.address2.trim() || null } : {}),
          ...(body.mapLink !== undefined ? { mapLink: body.mapLink.trim() || null } : {}),
        },
      });

      if (Array.isArray(body.products) && body.products.length > 0) {
        for (const item of body.products) {
          const catName = item.categoryName?.trim();
          if (!item.adId || !catName) continue;
          const ad = await this.prisma.advertisement.findFirst({
            where: { id: item.adId, vendorProfileId: user.vendorProfile.id },
            select: { productId: true },
          });
          if (!ad) continue;
          const slug = catName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || `cat-${Date.now()}`;
          let category = await this.prisma.productCategory.findFirst({
            where: { OR: [{ name: catName }, { slug }] },
          });
          if (!category) {
            category = await this.prisma.productCategory.create({
              data: { name: catName, slug },
            });
          }
          await this.prisma.product.update({
            where: { id: ad.productId },
            data: { categoryId: category.id },
          });
        }
      }
    }

    await this.auditService.logAction({
      actorId: adminId,
      action: 'SUPERADMIN_USER_INFO_UPDATED',
      entityType: 'USER',
      entityId: userId,
      metadata: body,
    });

    return updatedUser;
  }

  async reviewRegisteredUser(
    userId: string,
    adminId: string,
    action: 'APPROVE' | 'REJECT',
    reason?: string,
  ) {
    if (userId === adminId) {
      throw new BadRequestException('You cannot reject or suspend your own admin account.');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { vendorProfile: true },
    });
    if (!user) {
      throw new NotFoundException('Registered user not found.');
    }
    if (user.role === Role.SUPER_ADMIN) {
      throw new BadRequestException('Super Admin accounts cannot be rejected.');
    }

    const isApprove = action === 'APPROVE';
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        accountStatus: isApprove ? AccountStatus.ACTIVE : AccountStatus.SUSPENDED,
      },
      select: { id: true, displayName: true, email: true, role: true, accountStatus: true },
    });

    if (user.vendorProfile) {
      await this.prisma.vendorProfile.update({
        where: { userId },
        data: {
          verificationStatus: isApprove ? VendorStatus.VERIFIED : VendorStatus.REJECTED,
          verifiedAt: isApprove ? new Date() : null,
          rejectionReason: isApprove ? null : reason?.trim() || 'Rejected by administrator',
        },
      });
      if (isApprove) {
        await this.prisma.advertisement.updateMany({
          where: { vendorProfileId: user.vendorProfile.id, status: 'PENDING' },
          data: { status: 'ACTIVE' },
        });
      }
    }

    await this.prisma.notification.create({
      data: {
        userId,
        type: 'SYSTEM',
        priority: 'IMPORTANT',
        title: isApprove ? 'Account Verified by Admin' : 'Registration Rejected',
        message: isApprove
          ? 'Your MarketLens ET account has been verified and approved by an administrator.'
          : `Your registration was rejected by an administrator.${reason ? ` Reason: ${reason.trim()}` : ''}`,
        link: '/',
      },
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: isApprove ? 'ADMIN_USER_APPROVED' : 'ADMIN_USER_REJECTED',
      entityType: 'USER',
      entityId: userId,
      metadata: { reason: reason?.trim() || null },
    });

    return updatedUser;
  }

  async removeRegisteredUser(userId: string, adminId: string) {
    if (userId === adminId) {
      throw new BadRequestException('You cannot remove your own admin account.');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, displayName: true },
    });
    if (!user) {
      throw new NotFoundException('Registered user not found.');
    }
    if (user.role === Role.SUPER_ADMIN) {
      throw new BadRequestException('Super Admin accounts cannot be removed.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.priceReport.deleteMany({ where: { contributorId: userId } });
      await tx.user.delete({ where: { id: userId } });
    });

    await this.auditService.logAction({
      actorId: adminId,
      action: 'ADMIN_USER_REMOVED',
      entityType: 'USER',
      entityId: userId,
      metadata: { email: user.email, displayName: user.displayName, role: user.role },
    });

    return { success: true, message: 'User removed successfully', id: userId };
  }
}
