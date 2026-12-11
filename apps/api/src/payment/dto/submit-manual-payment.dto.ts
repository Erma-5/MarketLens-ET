import { IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitManualPaymentDto {
  @ApiProperty({ description: 'The subscription plan ID', example: 'plan-monthly' })
  @IsString()
  @IsNotEmpty()
  planId: string;

  @ApiProperty({ description: 'Payment method name or code', example: 'telebirr' })
  @IsString()
  @IsNotEmpty()
  paymentMethod: string;

  @ApiProperty({ description: 'Transaction reference number from bank/mobile money SMS or receipt', example: 'FT241289ABC12' })
  @IsString()
  @IsNotEmpty()
  transactionReference: string;

  @ApiProperty({ description: 'Optional uploaded receipt image/screenshot (data URL or file link)', required: false })
  @IsString()
  @IsOptional()
  receiptUrl?: string;

  @ApiProperty({ description: 'Additional depositor notes or account name', required: false })
  @IsString()
  @IsOptional()
  notes?: string;
}

