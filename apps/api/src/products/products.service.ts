import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(categoryId?: string, search?: string) {
    const where: any = { isActive: true };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.product.findMany({
      where,
      include: {
        category: true,
        canonicalUnit: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        canonicalUnit: true,
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID "${id}" was not found`);
    }

    return product;
  }

  async findAllCategories() {
    return this.prisma.productCategory.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
  }

  async findAllUnits(userId?: string) {
    // Show active & approved units, plus user's own custom units even if pending approval
    const conditions: any[] = [
      { isActive: true, isApproved: true },
    ];
    if (userId) {
      conditions.push({ createdById: userId, isActive: true });
    }

    return this.prisma.measurementUnit.findMany({
      where: {
        OR: conditions,
      },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Requirement 11: Custom Measurement Units
   * Allow users to create custom measurement units with validation, conversion, and description.
   */
  async createCustomUnit(
    userId: string,
    data: {
      name: string;
      symbol: string;
      measurementType: any;
      conversionToBase: number;
      description?: string;
    },
  ) {
    if (!data.name || !data.symbol || !data.measurementType || !data.conversionToBase) {
      throw new BadRequestException('Name, symbol, measurementType, and conversionToBase are required.');
    }

    if (data.conversionToBase <= 0) {
      throw new BadRequestException('conversionToBase must be greater than 0.');
    }

    // Check if symbol already exists
    const existing = await this.prisma.measurementUnit.findFirst({
      where: {
        OR: [
          { symbol: data.symbol.trim() },
          { name: data.name.trim() },
        ],
      },
    });

    if (existing) {
      throw new BadRequestException(`A unit with symbol "${data.symbol}" or name "${data.name}" already exists.`);
    }

    return this.prisma.measurementUnit.create({
      data: {
        name: data.name.trim(),
        symbol: data.symbol.trim(),
        measurementType: data.measurementType,
        conversionToBase: data.conversionToBase,
        description: data.description?.trim() || null,
        isCustom: true,
        isApproved: false, // Pending moderator approval for shared status
        createdById: userId,
        isActive: true,
      },
    });
  }

  async approveCustomUnit(unitId: string) {
    const unit = await this.prisma.measurementUnit.findUnique({
      where: { id: unitId },
    });
    if (!unit) {
      throw new NotFoundException(`Measurement unit ${unitId} not found`);
    }

    return this.prisma.measurementUnit.update({
      where: { id: unitId },
      data: { isApproved: true },
    });
  }
}
