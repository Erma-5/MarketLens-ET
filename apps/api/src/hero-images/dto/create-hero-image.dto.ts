import { IsNotEmpty, IsString, IsOptional, IsInt, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateHeroImageDto {
  @ApiProperty({ description: 'Image URL or base64 data string' })
  @IsNotEmpty()
  @IsString()
  imageUrl: string;

  @ApiPropertyOptional({ description: 'Optional label or title for the hero image' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: 'Display ordering index' })
  @IsOptional()
  @IsInt()
  order?: number;

  @ApiPropertyOptional({ description: 'Whether the image is actively shown on carousel' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

