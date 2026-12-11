import {
  Module,
  Injectable,
  Controller,
  Get,
  Post,
  Param,
  Body,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../common/prisma/prisma.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';

@Injectable()
export class EngagementService {
  constructor(private readonly prisma: PrismaService) {}

  async engageProduct(
    userId: string,
    productId: string,
    body: { rating?: number; toggleLike?: boolean; toggleFavourite?: boolean },
  ) {
    if (body.rating !== undefined && (body.rating < 1 || body.rating > 5)) {
      throw new BadRequestException('Rating must be between 1 and 5.');
    }

    const existing = await this.prisma.productEngagement.findUnique({
      where: { userId_productId: { userId, productId } },
    });

    const record = await this.prisma.productEngagement.upsert({
      where: { userId_productId: { userId, productId } },
      update: {
        ...(body.rating !== undefined ? { rating: Math.round(body.rating) } : {}),
        ...(body.toggleLike ? { liked: !(existing?.liked ?? false) } : {}),
        ...(body.toggleFavourite ? { isFavourite: !(existing?.isFavourite ?? false) } : {}),
      },
      create: {
        userId,
        productId,
        rating: body.rating !== undefined ? Math.round(body.rating) : null,
        liked: Boolean(body.toggleLike),
        isFavourite: Boolean(body.toggleFavourite),
      },
    });

    const stats = await this.getProductStats(productId, userId);
    return { record, stats };
  }

  async getProductStats(productId: string, userId?: string) {
    const all = await this.prisma.productEngagement.findMany({
      where: { productId },
    });
    const ratings = all.filter((e) => e.rating !== null).map((e) => e.rating as number);
    const avgRating =
      ratings.length > 0
        ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
        : 0;
    const likesCount = all.filter((e) => e.liked).length;
    const favouritesCount = all.filter((e) => e.isFavourite).length;
    const mine = userId ? all.find((e) => e.userId === userId) : null;

    return {
      productId,
      avgRating,
      totalRatings: ratings.length,
      likesCount,
      favouritesCount,
      userRating: mine?.rating ?? null,
      userLiked: mine?.liked ?? false,
      userIsFavourite: mine?.isFavourite ?? false,
    };
  }

  async engageSupplier(
    userId: string,
    vendorProfileId: string,
    body: { rating?: number; toggleLike?: boolean; toggleFavourite?: boolean },
  ) {
    if (body.rating !== undefined && (body.rating < 1 || body.rating > 5)) {
      throw new BadRequestException('Rating must be between 1 and 5.');
    }

    const existing = await this.prisma.supplierEngagement.findUnique({
      where: { userId_vendorProfileId: { userId, vendorProfileId } },
    });

    const record = await this.prisma.supplierEngagement.upsert({
      where: { userId_vendorProfileId: { userId, vendorProfileId } },
      update: {
        ...(body.rating !== undefined ? { rating: Math.round(body.rating) } : {}),
        ...(body.toggleLike ? { liked: !(existing?.liked ?? false) } : {}),
        ...(body.toggleFavourite ? { isFavourite: !(existing?.isFavourite ?? false) } : {}),
      },
      create: {
        userId,
        vendorProfileId,
        rating: body.rating !== undefined ? Math.round(body.rating) : null,
        liked: Boolean(body.toggleLike),
        isFavourite: Boolean(body.toggleFavourite),
      },
    });

    const stats = await this.getSupplierStats(vendorProfileId, userId);
    return { record, stats };
  }

  async getSupplierStats(vendorProfileId: string, userId?: string) {
    const all = await this.prisma.supplierEngagement.findMany({
      where: { vendorProfileId },
    });
    const ratings = all.filter((e) => e.rating !== null).map((e) => e.rating as number);
    const avgRating =
      ratings.length > 0
        ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
        : 0;
    const likesCount = all.filter((e) => e.liked).length;
    const favouritesCount = all.filter((e) => e.isFavourite).length;
    const mine = userId ? all.find((e) => e.userId === userId) : null;

    return {
      vendorProfileId,
      avgRating,
      totalRatings: ratings.length,
      likesCount,
      favouritesCount,
      userRating: mine?.rating ?? null,
      userLiked: mine?.liked ?? false,
      userIsFavourite: mine?.isFavourite ?? false,
    };
  }

  async getMyFavourites(userId: string) {
    const [products, suppliers] = await Promise.all([
      this.prisma.productEngagement.findMany({
        where: { userId, isFavourite: true },
        select: { productId: true, rating: true, liked: true },
      }),
      this.prisma.supplierEngagement.findMany({
        where: { userId, isFavourite: true },
        select: { vendorProfileId: true, rating: true, liked: true },
      }),
    ]);

    return {
      productIds: products.map((p) => p.productId),
      vendorProfileIds: suppliers.map((s) => s.vendorProfileId),
    };
  }
}

@ApiTags('Engagement')
@Controller('engagement')
export class EngagementController {
  constructor(private readonly engagementService: EngagementService) {}

  @Post('product/:productId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Rate, like, or favourite a product' })
  engageProduct(
    @CurrentUser('id') userId: string,
    @Param('productId') productId: string,
    @Body() body: { rating?: number; toggleLike?: boolean; toggleFavourite?: boolean },
  ) {
    return this.engagementService.engageProduct(userId, productId, body);
  }

  @Public()
  @Get('product/:productId')
  @ApiOperation({ summary: 'Get product engagement stats' })
  getProductStats(
    @Param('productId') productId: string,
    @CurrentUser('id') userId?: string,
  ) {
    return this.engagementService.getProductStats(productId, userId);
  }

  @Post('supplier/:vendorProfileId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Rate, like, or favourite a supplier' })
  engageSupplier(
    @CurrentUser('id') userId: string,
    @Param('vendorProfileId') vendorProfileId: string,
    @Body() body: { rating?: number; toggleLike?: boolean; toggleFavourite?: boolean },
  ) {
    return this.engagementService.engageSupplier(userId, vendorProfileId, body);
  }

  @Public()
  @Get('supplier/:vendorProfileId')
  @ApiOperation({ summary: 'Get supplier engagement stats' })
  getSupplierStats(
    @Param('vendorProfileId') vendorProfileId: string,
    @CurrentUser('id') userId?: string,
  ) {
    return this.engagementService.getSupplierStats(vendorProfileId, userId);
  }

  @Get('my-favourites')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user favourite products and suppliers' })
  getMyFavourites(@CurrentUser('id') userId: string) {
    return this.engagementService.getMyFavourites(userId);
  }
}

@Module({
  controllers: [EngagementController],
  providers: [EngagementService, PrismaService],
  exports: [EngagementService],
})
export class EngagementModule {}
