import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { HeroImagesService } from './hero-images.service';
import { CreateHeroImageDto } from './dto/create-hero-image.dto';
import { UpdateHeroImageDto } from './dto/update-hero-image.dto';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '@prisma/client';

@ApiTags('Hero Banners')
@Controller('hero-images')
export class HeroImagesController {
  constructor(private readonly heroImagesService: HeroImagesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List active hero carousel images for homepage (Public)' })
  async getActiveImages() {
    return this.heroImagesService.getActiveImages();
  }

  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.MODERATOR)
  @Get('admin')
  @ApiOperation({ summary: 'List all hero images for admin management' })
  async getAllForAdmin() {
    return this.heroImagesService.getAllImagesForAdmin();
  }

  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Add a new hero image (Admin only)' })
  async createImage(@Body() dto: CreateHeroImageDto) {
    return this.heroImagesService.createImage(dto);
  }

  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a hero image (Admin only)' })
  async updateImage(
    @Param('id') id: string,
    @Body() dto: UpdateHeroImageDto,
  ) {
    return this.heroImagesService.updateImage(id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a hero image (Admin only)' })
  async deleteImage(@Param('id') id: string) {
    return this.heroImagesService.deleteImage(id);
  }
}

