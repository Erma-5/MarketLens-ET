import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { Public } from '../common/decorators/public.decorator';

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
  @ApiOperation({ summary: 'List all active measurement units' })
  async getUnits() {
    return this.productsService.findAllUnits();
  }
}
