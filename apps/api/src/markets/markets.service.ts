import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class MarketsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(city?: string, search?: string) {
    const where: any = { isActive: true };

    if (city) {
      where.city = { contains: city, mode: 'insensitive' };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { region: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.market.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            priceReports: {
              where: { status: 'APPROVED' },
            },
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const market = await this.prisma.market.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            priceReports: {
              where: { status: 'APPROVED' },
            },
          },
        },
      },
    });

    if (!market) {
      throw new NotFoundException(`Market with ID "${id}" was not found`);
    }

    return market;
  }
}
