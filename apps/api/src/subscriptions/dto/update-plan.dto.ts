import { IsNumber, IsOptional, IsString, IsBoolean, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdatePlanDto {
  @ApiPropertyOptional({ example: 'MarketLens ET Premium Access' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 200 })
  @IsNumber()
  @Min(1)
  @IsOptional()
  price?: number;

  @ApiPropertyOptional({ example: 30 })
  @IsNumber()
  @Min(1)
  @IsOptional()
  durationDays?: number;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

