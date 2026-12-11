import { Module } from '@nestjs/common';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';
import { PaymentModule } from '../payment/payment.module';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Module({
  imports: [PaymentModule],
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService, PrismaService, AuditService],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}

