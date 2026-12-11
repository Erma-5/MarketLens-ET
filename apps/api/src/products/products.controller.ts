import { Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@ApiTags('Products & Categories')
@Controller()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Public()
  @Get('products')
  @ApiOperation({ summary: 'List all active products with category and canonical unit' })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  async getProducts(
    @Query('categoryId') categoryId?: string,
    @Query('search') search?: string,
  ) {
    return this.productsService.findAll(categoryId, search);
  }

  @Public()
  @Get('products/:id')
  @ApiOperation({ summary: 'Get details of a specific product' })
  async getProduct(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'List all product categories' })
  async getCategories() {
    return this.productsService.findAllCategories();
  }

  @Public()
  @Get('units')
  @ApiOperation({ summary: 'List all approved measurement units' })
  async getUnits(@Query('userId') userId?: string) {
    return this.productsService.findAllUnits(userId);
  }

  @Post('units/custom')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a custom measurement unit for approval' })
  async createCustomUnit(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      name: string;
      symbol: string;
      measurementType: any;
      conversionToBase: number;
      description?: string;
    },
  ) {
    return this.productsService.createCustomUnit(userId, body);
  }

  @Patch('units/:id/approve')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.MODERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Moderator / Admin: Approve custom measurement unit' })
  async approveCustomUnit(@Param('id') id: string) {
    return this.productsService.approveCustomUnit(id);
  }
}
