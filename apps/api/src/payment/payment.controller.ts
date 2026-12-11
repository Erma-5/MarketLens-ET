import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  Headers,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import { SubmitManualPaymentDto } from './dto/submit-manual-payment.dto';
import { RejectPaymentDto } from './dto/reject-payment.dto';

@ApiTags('Payments')
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Public()
  @Get('methods')
  @ApiOperation({ summary: 'List enabled payment methods dynamically retrieved from Chapa' })
  async getPaymentMethods() {
    return this.paymentService.getPaymentMethods();
  }

  @Post('submit')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit manual payment transaction reference and receipt for admin verification' })
  async submitManualPayment(
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitManualPaymentDto,
  ) {
    return this.paymentService.submitManualPayment(userId, dto);
  }

  @Post('initialize')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initialize a Direct Mobile Money Push payment (Chapa USSD prompt)' })
  async initializeDirectPayment(
    @CurrentUser('id') userId: string,
    @Body() body: { amount?: number; phoneNumber: string; planId?: string },
  ) {
    return this.paymentService.initializeDirectPayment(userId, body);
  }

  @Get('status/:txRef')
  @Public()
  @ApiOperation({ summary: 'Poll transaction status for direct mobile money push' })
  async getDirectPaymentStatus(
    @Param('txRef') txRef: string,
    @Query('simulateSuccess') simulateSuccess?: string,
  ) {
    if (simulateSuccess === 'true') {
      await this.paymentService.activateSuccessfulDirectPayment(txRef);
    }
    return this.paymentService.getDirectPaymentStatus(txRef);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List user payment transaction history and pending requests' })
  async getMyPayments(@CurrentUser('id') userId: string) {
    return this.paymentService.getMyPayments(userId);
  }

  // --- Administrator Payment Endpoints ---

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get('admin/all')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: List all payments with status/verification breakdown' })
  async getAdminAllPayments(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: any,
    @Query('search') search?: string,
  ) {
    return this.paymentService.getAdminPayments({ page, limit, status, search });
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get('admin/pending')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: List pending payment submissions awaiting verification' })
  async getAdminPendingPayments(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.paymentService.getAdminPendingPayments({ page, limit });
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Patch('admin/:id/approve')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Verify and approve a payment, activating the subscription' })
  async approvePayment(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.paymentService.approvePayment(id, adminId);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Patch('admin/:id/reject')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Reject a payment submission with reason' })
  async rejectPayment(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body() dto: RejectPaymentDto,
  ) {
    return this.paymentService.rejectPayment(id, adminId, dto.reason);
  }

  @Get(':reference/status')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Query and verify payment status by merchant transaction reference' })
  @ApiResponse({ status: 200, description: 'Current payment and subscription status' })
  async getPaymentStatus(
    @Param('reference') reference: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.paymentService.getPaymentStatus(reference, user);
  }

  @Public()
  @Post('chapa/webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process asynchronous Chapa payment webhook notification' })
  async handleChapaWebhook(
    @Body() body: any,
    @Headers('x-chapa-signature') signature: string,
    @Headers('chapa-signature') altSignature: string,
  ) {
    const activeSig = signature || altSignature || '';
    return this.paymentService.processChapaWebhook(body, activeSig);
  }
}

