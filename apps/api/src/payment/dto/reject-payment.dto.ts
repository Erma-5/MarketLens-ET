import { IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RejectPaymentDto {
  @ApiProperty({ description: 'Reason for rejecting the payment submission', example: 'Transaction reference not found in bank statement' })
  @IsString()
  @IsNotEmpty()
  reason: string;
}

