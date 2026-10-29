import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';
import { ReportStatus } from '@prisma/client';

export class ModerateReportDto {
  @ApiProperty({
    enum: [ReportStatus.APPROVED, ReportStatus.REJECTED, ReportStatus.NEEDS_CORRECTION],
    example: ReportStatus.APPROVED,
    description: 'Target moderation status',
  })
  @IsEnum(ReportStatus)
  @IsNotEmpty()
  status!: ReportStatus;

  @ApiPropertyOptional({
    example: 'Price matches local cooperative rate',
    description: 'Reason for rejection or requested correction (required when rejecting or requesting correction)',
  })
  @ValidateIf((o) => o.status === ReportStatus.REJECTED || o.status === ReportStatus.NEEDS_CORRECTION)
  @IsNotEmpty({ message: 'A moderation reason is required when rejecting or requesting correction' })
  @IsString()
  @MaxLength(300)
  moderationReason?: string;
}
