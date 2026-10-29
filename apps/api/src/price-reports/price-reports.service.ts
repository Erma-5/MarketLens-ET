import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreatePriceReportDto } from './dto/create-price-report.dto';
import { UpdatePriceReportDto } from './dto/update-price-report.dto';
import { ReportStatus, Role, Prisma } from '@prisma/client';
import {
  normalizePrice,
  isOutlier,
  isDuplicateCandidate,
} from '@marketlens/shared';

@Injectable()
export class PriceReportsService {
  private readonly logger = new Logger(PriceReportsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Submits a new price observation from an authenticated contributor.
   */
  async create(contributorId: string, dto: CreatePriceReportDto) {
    // 1. Validate date bounds
    const obsDate = new Date(dto.observationDate);
    const now = new Date();
    if (isNaN(obsDate.getTime())) {
      throw new BadRequestException('Observation date is invalid');
    }
    // Cannot be in the future (allow 1h clock drift)
    if (obsDate.getTime() > now.getTime() + 60 * 60 * 1000) {
      throw new BadRequestException('Observation date cannot be in the future');
    }
    // Cannot be older than 90 days
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    if (obsDate.getTime() < ninetyDaysAgo.getTime()) {
      throw new BadRequestException('Observation date cannot be older than 90 days');
    }

    // 2. Fetch product, market, and units
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      include: { canonicalUnit: true },
    });
    if (!product || !product.isActive) {
      throw new NotFoundException('Active product not found');
    }

    const market = await this.prisma.market.findUnique({
      where: { id: dto.marketId },
    });
    if (!market || !market.isActive) {
      throw new NotFoundException('Active market not found');
    }

    const originalUnit = await this.prisma.measurementUnit.findUnique({
      where: { id: dto.originalUnitId },
    });
    if (!originalUnit || !originalUnit.isActive) {
      throw new NotFoundException('Active measurement unit not found');
    }

    // 3. Mathematical unit normalization
    const quantity = dto.quantity && dto.quantity > 0 ? dto.quantity : 1.0;
    const normResult = normalizePrice(
      dto.originalPrice,
      quantity,
      {
        id: originalUnit.id,
        name: originalUnit.name,
        symbol: originalUnit.symbol,
        measurementType: originalUnit.measurementType as any,
        conversionToBase: Number(originalUnit.conversionToBase),
        isActive: originalUnit.isActive,
      },
      {
        id: product.canonicalUnit.id,
        name: product.canonicalUnit.name,
        symbol: product.canonicalUnit.symbol,
        measurementType: product.canonicalUnit.measurementType as any,
        conversionToBase: Number(product.canonicalUnit.conversionToBase),
        isActive: product.canonicalUnit.isActive,
      },
    );

    if (!normResult.success) {
      throw new BadRequestException(normResult.error);
    }

    // 4. Duplicate candidate detection: Check recent submissions by this user
    const recentUserSubmissions = await this.prisma.priceReport.findMany({
      where: {
        contributorId,
        productId: dto.productId,
        marketId: dto.marketId,
      },
      select: {
        contributorId: true,
        productId: true,
        marketId: true,
        observationDate: true,
      },
      take: 10,
    });

    const isDuplicate = isDuplicateCandidate(recentUserSubmissions, {
      contributorId,
      productId: dto.productId,
      marketId: dto.marketId,
      observationDate: obsDate,
    });

    // 5. Outlier detection against recent approved observations for this product
    const recentApprovedReports = await this.prisma.priceReport.findMany({
      where: {
        productId: dto.productId,
        status: ReportStatus.APPROVED,
        normalizedPrice: { not: null },
      },
      select: { normalizedPrice: true },
      take: 20,
    });

    const historicalPrices = recentApprovedReports
      .map((r) => Number(r.normalizedPrice))
      .filter((p) => !isNaN(p) && p > 0);

    const priceIsOutlier = isOutlier(normResult.normalizedPrice!, historicalPrices);

    // Build internal flags
    let autoNotes = dto.notes || '';
    if (isDuplicate) {
      autoNotes += autoNotes ? ' | [FLAG: Potential Duplicate]' : '[FLAG: Potential Duplicate]';
    }
    if (priceIsOutlier) {
      autoNotes += autoNotes ? ' | [FLAG: Price Anomaly]' : '[FLAG: Price Anomaly]';
    }

    // 6. Create PriceReport in PENDING status
    const report = await this.prisma.priceReport.create({
      data: {
        productId: dto.productId,
        marketId: dto.marketId,
        contributorId,
        originalPrice: new Prisma.Decimal(dto.originalPrice),
        originalUnitId: dto.originalUnitId,
        normalizedPrice: new Prisma.Decimal(normResult.normalizedPrice!),
        normalizedUnitId: normResult.normalizedUnitId!,
        quantity: new Prisma.Decimal(quantity),
        observationDate: obsDate,
        notes: autoNotes.trim() || null,
        status: ReportStatus.PENDING,
      },
      include: {
        product: { select: { id: true, name: true, slug: true } },
        market: { select: { id: true, name: true, city: true } },
        originalUnit: true,
        normalizedUnit: true,
      },
    });

    await this.auditService.logAction({
      actorId: contributorId,
      action: 'PRICE_REPORT_SUBMITTED',
      entityType: 'PRICE_REPORT',
      entityId: report.id,
      metadata: {
        productId: dto.productId,
        marketId: dto.marketId,
        price: dto.originalPrice,
        isDuplicate,
        isOutlier: priceIsOutlier,
      },
    });

    return report;
  }

  /**
   * Public list of APPROVED price observations with filtering & pagination.
   */
  async findAllApproved(params: {
    productId?: string;
    marketId?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.PriceReportWhereInput = {
      status: ReportStatus.APPROVED,
    };

    if (params.productId) {
      where.productId = params.productId;
    }
    if (params.marketId) {
      where.marketId = params.marketId;
    }
    if (params.startDate || params.endDate) {
      where.observationDate = {};
      if (params.startDate) {
        where.observationDate.gte = new Date(params.startDate);
      }
      if (params.endDate) {
        where.observationDate.lte = new Date(params.endDate);
      }
    }

    const [reports, total] = await Promise.all([
      this.prisma.priceReport.findMany({
        where,
        skip,
        take: limit,
        orderBy: { observationDate: 'desc' },
        include: {
          product: { select: { id: true, name: true, slug: true } },
          market: { select: { id: true, name: true, city: true, region: true } },
          originalUnit: { select: { id: true, name: true, symbol: true } },
          normalizedUnit: { select: { id: true, name: true, symbol: true } },
          contributor: { select: { id: true, displayName: true } },
        },
      }),
      this.prisma.priceReport.count({ where }),
    ]);

    return {
      data: reports.map((r) => ({
        ...r,
        originalPrice: Number(r.originalPrice),
        normalizedPrice: r.normalizedPrice ? Number(r.normalizedPrice) : null,
        quantity: Number(r.quantity),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single price report with permission check.
   */
  async findOne(id: string, user?: { id: string; role: Role }) {
    const report = await this.prisma.priceReport.findUnique({
      where: { id },
      include: {
        product: true,
        market: true,
        originalUnit: true,
        normalizedUnit: true,
        contributor: { select: { id: true, displayName: true, email: true } },
        moderatedBy: { select: { id: true, displayName: true } },
      },
    });

    if (!report) {
      throw new NotFoundException(`Price report with ID "${id}" was not found`);
    }

    // Public users can only view APPROVED reports
    if (report.status !== ReportStatus.APPROVED) {
      const isOwner = user && user.id === report.contributorId;
      const isStaff = user && (user.role === Role.ADMIN || user.role === Role.MODERATOR);
      if (!isOwner && !isStaff) {
        throw new ForbiddenException('You do not have permission to view this unpublished report');
      }
    }

    return {
      ...report,
      originalPrice: Number(report.originalPrice),
      normalizedPrice: report.normalizedPrice ? Number(report.normalizedPrice) : null,
      quantity: Number(report.quantity),
    };
  }

  /**
   * Contributor's own submissions.
   */
  async findUserReports(contributorId: string) {
    const reports = await this.prisma.priceReport.findMany({
      where: { contributorId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, name: true, slug: true } },
        market: { select: { id: true, name: true, city: true } },
        originalUnit: true,
        normalizedUnit: true,
        moderatedBy: { select: { id: true, displayName: true } },
      },
    });

    return reports.map((r) => ({
      ...r,
      originalPrice: Number(r.originalPrice),
      normalizedPrice: r.normalizedPrice ? Number(r.normalizedPrice) : null,
      quantity: Number(r.quantity),
    }));
  }

  /**
   * Update report by contributor if PENDING or NEEDS_CORRECTION.
   */
  async updateReport(
    id: string,
    contributorId: string,
    dto: UpdatePriceReportDto,
  ) {
    const existing = await this.prisma.priceReport.findUnique({
      where: { id },
      include: {
        product: { include: { canonicalUnit: true } },
        originalUnit: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Report not found');
    }

    // Ownership check
    if (existing.contributorId !== contributorId) {
      throw new ForbiddenException('You cannot edit submissions belonging to other contributors');
    }

    // Status check
    if (
      existing.status !== ReportStatus.PENDING &&
      existing.status !== ReportStatus.NEEDS_CORRECTION
    ) {
      throw new BadRequestException(
        'Only reports in PENDING or NEEDS_CORRECTION status can be updated',
      );
    }

    const price = dto.originalPrice ?? Number(existing.originalPrice);
    const quantity = dto.quantity ?? Number(existing.quantity);
    const originalUnitId = dto.originalUnitId ?? existing.originalUnitId;

    let originalUnit = existing.originalUnit;
    if (dto.originalUnitId && dto.originalUnitId !== existing.originalUnitId) {
      const u = await this.prisma.measurementUnit.findUnique({
        where: { id: dto.originalUnitId },
      });
      if (!u) throw new BadRequestException('Invalid unit ID');
      originalUnit = u;
    }

    const normResult = normalizePrice(
      price,
      quantity,
      {
        id: originalUnit.id,
        name: originalUnit.name,
        symbol: originalUnit.symbol,
        measurementType: originalUnit.measurementType as any,
        conversionToBase: Number(originalUnit.conversionToBase),
        isActive: originalUnit.isActive,
      },
      {
        id: existing.product.canonicalUnit.id,
        name: existing.product.canonicalUnit.name,
        symbol: existing.product.canonicalUnit.symbol,
        measurementType: existing.product.canonicalUnit.measurementType as any,
        conversionToBase: Number(existing.product.canonicalUnit.conversionToBase),
        isActive: existing.product.canonicalUnit.isActive,
      },
    );

    if (!normResult.success) {
      throw new BadRequestException(normResult.error);
    }

    const updated = await this.prisma.priceReport.update({
      where: { id },
      data: {
        originalPrice: new Prisma.Decimal(price),
        quantity: new Prisma.Decimal(quantity),
        originalUnitId,
        normalizedPrice: new Prisma.Decimal(normResult.normalizedPrice!),
        notes: dto.notes !== undefined ? dto.notes : existing.notes,
        status: ReportStatus.PENDING, // revert to PENDING for moderator review
        moderationReason: null,
      },
      include: {
        product: true,
        market: true,
        originalUnit: true,
      },
    });

    await this.auditService.logAction({
      actorId: contributorId,
      action: 'PRICE_REPORT_UPDATED',
      entityType: 'PRICE_REPORT',
      entityId: id,
    });

    return {
      ...updated,
      originalPrice: Number(updated.originalPrice),
      normalizedPrice: updated.normalizedPrice ? Number(updated.normalizedPrice) : null,
      quantity: Number(updated.quantity),
    };
  }
}
