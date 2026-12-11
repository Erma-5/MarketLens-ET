import { IsNotEmpty, IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePlanDto {
  @ApiProperty({ description: 'Plan display name', example: 'Monthly Subscription' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Price in ETB', example: 200 })
  @IsNumber()
  @Min(1)
  price: number;

  @ApiProperty({ description: 'Duration in days', example: 30 })
  @IsNumber()
  @Min(1)
  durationDays: number;

  @ApiProperty({ description: 'Currency code', example: 'ETB', required: false })
  @IsString()
  @IsOptional()
  currency?: string;
}

