import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateHeroImageDto } from './dto/create-hero-image.dto';
import { UpdateHeroImageDto } from './dto/update-hero-image.dto';

@Injectable()
export class HeroImagesService {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveImages() {
    const images = await this.prisma.heroImage.findMany({
      where: { isActive: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });

    if (images.length === 0) {
      return [
        {
          id: 'default-1',
          imageUrl: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=600&q=80',
          title: 'Fresh Vegetables in Ethiopian Market',
          order: 1,
          isActive: true,
        },
      ];
    }

    return images;
  }

  async getAllImagesForAdmin() {
    return this.prisma.heroImage.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createImage(dto: CreateHeroImageDto) {
    const highest = await this.prisma.heroImage.findFirst({
      orderBy: { order: 'desc' },
    });
    const nextOrder = dto.order !== undefined ? dto.order : (highest ? highest.order + 1 : 1);

    return this.prisma.heroImage.create({
      data: {
        imageUrl: dto.imageUrl,
        title: dto.title?.trim() || null,
        order: nextOrder,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
    });
  }

  async updateImage(id: string, dto: UpdateHeroImageDto) {
    const existing = await this.prisma.heroImage.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Hero image with id ${id} not found`);
    }

    return this.prisma.heroImage.update({
      where: { id },
      data: {
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        ...(dto.title !== undefined && { title: dto.title?.trim() || null }),
        ...(dto.order !== undefined && { order: dto.order }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }

  async deleteImage(id: string) {
    const existing = await this.prisma.heroImage.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Hero image with id ${id} not found`);
    }

    await this.prisma.heroImage.delete({ where: { id } });
    return { success: true, message: 'Hero image deleted successfully' };
  }
}

