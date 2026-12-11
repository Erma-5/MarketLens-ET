import {
  Controller,
  Post,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  Header,
  Req,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { ChapaUssdService, ChapaUssdWebhookPayload } from './chapa-ussd.service';

@ApiTags('Chapa Aggregator & USSD')
@Controller('webhooks')
export class ChapaUssdController {
  private readonly logger = new Logger(ChapaUssdController.name);

  constructor(private readonly chapaUssdService: ChapaUssdService) {}

  /**
   * Endpoint for Chapa USSD Aggregator Webhook
   * Compatible with Ethio Telecom *804# USSD Gateway
   */
  @Public()
  @Post('ussd')
  @HttpCode(HttpStatus.OK)
  @Header('Content-Type', 'text/plain')
  @ApiOperation({ summary: 'Chapa USSD Aggregator Gateway Webhook (*804#)' })
  @ApiResponse({ status: 200, description: 'USSD prompt starting with CON or END' })
  async handleUssd(
    @Body() body: any,
    @Headers('x-chapa-signature') signature: string,
    @Headers('chapa-signature') altSig: string,
  ): Promise<string> {
    const rawSig = signature || altSig || '';
    
    // Validate signature in production
    const isAuthentic = this.chapaUssdService.verifySignature(JSON.stringify(body), rawSig);
    if (!isAuthentic && process.env.NODE_ENV === 'production') {
      this.logger.warn(`Unauthorized Chapa USSD Webhook attempt from signature: ${rawSig}`);
      throw new ForbiddenException('Invalid Chapa signature');
    }

    // Chapa/Africa's Talking standardized payload fields
    const payload: ChapaUssdWebhookPayload = {
      sessionId: body.sessionId || body.session_id || `sess_${Date.now()}`,
      serviceCode: body.serviceCode || body.service_code || '*804#',
      phoneNumber: body.phoneNumber || body.phone_number || body.msisdn || '',
      text: body.text !== undefined ? String(body.text) : '',
      networkCode: body.networkCode || body.operator || 'ETH-ETHIOTELECOM',
    };

    return this.chapaUssdService.handleUssdSession(payload);
  }

  /**
   * Endpoint for Chapa Automated Payment Webhook with HMAC signature verification
   */
  @Public()
  @Post('chapa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Chapa Payment Gateway Webhook for Automated Subscriptions' })
  async handleChapaPayment(
    @Body() body: any,
    @Headers('x-chapa-signature') signature: string,
    @Headers('chapa-signature') altSig: string,
  ) {
    const rawSig = signature || altSig || '';
    const txRef = body?.tx_ref;
    
    // Validate signature
    const isAuthentic = this.chapaUssdService.verifySignature(JSON.stringify(body), rawSig);
    if (!isAuthentic && process.env.NODE_ENV === 'production') {
      this.logger.warn(`Unauthorized Chapa Payment Webhook signature for ${txRef}`);
      throw new ForbiddenException('Invalid Chapa webhook signature');
    }

    if (txRef && (body.status === 'success' || body.event === 'charge.success')) {
      // Activate payment transaction
      return this.chapaUssdService.handleUssdSession({
        sessionId: 'wh_' + Date.now(),
        serviceCode: 'PAYMENT_WEBHOOK',
        phoneNumber: body.phone_number || '',
        text: 'SUCCESS',
      }).then(() => ({ status: 'success', txRef }));
    }

    return { status: 'success', received: true };
  }
}
