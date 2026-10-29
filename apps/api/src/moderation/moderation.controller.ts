import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ModerationService } from './moderation.service';
import { ModerateReportDto } from './dto/moderate-report.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '@prisma/client';

@ApiTags('Administration & Moderation')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Controller('admin')
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  @Roles(Role.MODERATOR, Role.ADMIN)
  @Get('price-reports/pending')
  @ApiOperation({ summary: 'List pending and correction-requested reports for moderation triage' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getPendingReports(@Query('limit') limit?: number) {
    return this.moderationService.getPendingReports(limit ? Number(limit) : undefined);
  }

  @Roles(Role.MODERATOR, Role.ADMIN)
  @Patch('price-reports/:id/moderate')
  @ApiOperation({ summary: 'Approve, reject, or request correction of a price report' })
  async moderateReport(
    @Param('id') id: string,
    @CurrentUser('id') moderatorId: string,
    @Body() dto: ModerateReportDto,
  ) {
    return this.moderationService.moderateReport(id, moderatorId, dto);
  }

  @Roles(Role.ADMIN)
  @Get('audit-logs')
  @ApiOperation({ summary: 'View immutable system and moderation audit logs (Admin only)' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAuditLogs(@Query('limit') limit?: number) {
    return this.moderationService.getAuditLogs(limit ? Number(limit) : undefined);
  }
}
