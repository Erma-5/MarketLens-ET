import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CheckoutDto {
  @ApiPropertyOptional({ example: 'plan-premium-monthly', description: 'ID of subscription plan to purchase' })
  @IsString()
  @IsOptional()
  planId?: string;
}

