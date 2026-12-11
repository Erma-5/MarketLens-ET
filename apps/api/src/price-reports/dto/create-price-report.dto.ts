import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
} from 'class-validator';

export class CreatePriceReportDto {
  @ApiProperty({ example: 'prod-tom-001', description: 'Product UUID' })
  @IsUUID()
  @IsNotEmpty()
  productId!: string;

  @ApiProperty({ example: 'mkt-sik-001', description: 'Market UUID' })
  @IsUUID()
  @IsNotEmpty()
  marketId!: string;

  @ApiProperty({ example: 50.0, description: 'Observed price in Ethiopian Birr (ETB)' })
  @IsNumber()
  @IsPositive({ message: 'Price must be strictly positive' })
  @Max(1000000)
  originalPrice!: number;

  @ApiProperty({ example: 'u-kg-001', description: 'Measurement Unit UUID' })
  @IsUUID()
  @IsNotEmpty()
  originalUnitId!: string;

  @ApiPropertyOptional({ example: 1.0, description: 'Observed quantity (default: 1.0)' })
  @IsOptional()
  @IsNumber()
  @IsPositive()
  quantity?: number;

  @ApiProperty({ example: '2026-10-29T10:00:00Z', description: 'Date price was observed' })
  @IsDateString({}, { message: 'Observation date must be a valid ISO-8601 string' })
  @IsNotEmpty()
  observationDate!: string;

  @ApiPropertyOptional({ example: 'Purchased at morning cooperative truck', description: 'Optional observation note' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @ApiPropertyOptional({ description: 'Verified submission fee payment ID (if required)' })
  @IsOptional()
  @IsUUID()
  paymentId?: string;
}
