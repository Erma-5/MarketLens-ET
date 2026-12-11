import { Module } from '@nestjs/common';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { ChapaService } from './chapa.service';
import { ChapaUssdService } from './chapa-ussd.service';
import { ChapaUssdController } from './chapa-ussd.controller';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Module({
  controllers: [PaymentController, ChapaUssdController],
  providers: [PaymentService, ChapaService, ChapaUssdService, PrismaService, AuditService],
  exports: [PaymentService, ChapaService, ChapaUssdService],
})
export class PaymentModule {}

