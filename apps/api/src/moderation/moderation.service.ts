import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ModerateReportDto } from './dto/moderate-report.dto';
import { ReportStatus } from '@prisma/client';

@Injectable()
export class ModerationService {
  private readonly logger = new Logger(ModerationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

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

    const updated = await this.prisma.priceReport.update({
      where: { id },
      data: {
        status: dto.status,
        moderationReason: dto.moderationReason ? dto.moderationReason.trim() : null,
        moderatedById: moderatorId,
        moderatedAt: new Date(),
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
        status: dto.status,
        reason: dto.moderationReason,
        productId: report.productId,
        marketId: report.marketId,
      },
    });

    this.logger.log(`Report ${id} moderated to status: ${dto.status} by moderator ${moderatorId}`);

    return {
      ...updated,
      originalPrice: Number(updated.originalPrice),
      normalizedPrice: updated.normalizedPrice ? Number(updated.normalizedPrice) : null,
      quantity: Number(updated.quantity),
    };
  }

  async getAuditLogs(limit: number = 50) {
    return this.auditService.getRecentAuditLogs(limit);
  }
}
