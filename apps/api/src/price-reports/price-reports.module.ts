import { Module } from '@nestjs/common';
import { PriceReportsService } from './price-reports.service';
import { PriceReportsController } from './price-reports.controller';
import { PrismaService } from '../common/prisma/prisma.service';

@Module({
  controllers: [PriceReportsController],
  providers: [PriceReportsService, PrismaService],
  exports: [PriceReportsService],
})
export class PriceReportsModule {}
