import { Module } from '@nestjs/common';
import { HeroImagesService } from './hero-images.service';
import { HeroImagesController } from './hero-images.controller';
import { PrismaService } from '../common/prisma/prisma.service';

@Module({
  controllers: [HeroImagesController],
  providers: [HeroImagesService, PrismaService],
  exports: [HeroImagesService],
})
export class HeroImagesModule {}

