import {
  Controller,
  Get,
  Patch,
  Delete,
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

  @Roles(Role.MODERATOR, Role.ADMIN, Role.SUPER_ADMIN)
  @Get('price-reports/pending')
  @ApiOperation({ summary: 'List pending and correction-requested reports for moderation triage' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getPendingReports(@Query('limit') limit?: number) {
    return this.moderationService.getPendingReports(limit ? Number(limit) : undefined);
  }

  @Roles(Role.MODERATOR, Role.ADMIN, Role.SUPER_ADMIN)
  @Get('price-reports')
  @ApiOperation({ summary: 'List reports filtered by status for admin/moderator triage' })
  @ApiQuery({ name: 'status', required: false, enum: ['PENDING', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION'] })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAllReports(@Query('status') status?: any, @Query('limit') limit?: number) {
    return this.moderationService.getAllReports(status, limit ? Number(limit) : undefined);
  }

  @Roles(Role.MODERATOR, Role.ADMIN, Role.SUPER_ADMIN)
  @Patch('price-reports/:id/moderate')
  @ApiOperation({ summary: 'Approve, reject, or request correction of a price report' })
  async moderateReport(
    @Param('id') id: string,
    @CurrentUser('id') moderatorId: string,
    @Body() dto: ModerateReportDto,
  ) {
    return this.moderationService.moderateReport(id, moderatorId, dto);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Delete('price-reports/:id')
  @ApiOperation({ summary: 'Soft-delete a price report with justification' })
  async deleteReport(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body('reason') reason: string,
  ) {
    return this.moderationService.deleteReport(id, adminId, reason);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Patch('price-reports/:id/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted price report' })
  async restoreReport(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.moderationService.restoreReport(id, adminId);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get('audit-logs')
  @ApiOperation({ summary: 'View immutable system and moderation audit logs (Admin only)' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getAuditLogs(@Query('limit') limit?: number) {
    return this.moderationService.getAuditLogs(limit ? Number(limit) : undefined);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get('registered-users')
  @ApiOperation({ summary: 'List registered users and unread registration notification count' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getRegisteredUsers(@CurrentUser('id') adminId: string, @Query('limit') limit?: number) {
    return this.moderationService.getRegisteredUsers(adminId, limit ? Number(limit) : undefined);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Patch('registered-users/alerts-read')
  @ApiOperation({ summary: 'Mark admin user registration alerts as read' })
  async markRegistrationAlertsRead(@CurrentUser('id') adminId: string) {
    return this.moderationService.markRegistrationAlertsRead(adminId);
  }

  @Roles(Role.SUPER_ADMIN)
  @Patch('registered-users/:id')
  @ApiOperation({ summary: 'Edit full registered user and vendor info (SuperAdmin only)' })
  async updateRegisteredUserFullInfo(
    @Param('id') userId: string,
    @CurrentUser('id') adminId: string,
    @Body() body: any,
  ) {
    return this.moderationService.updateRegisteredUserFullInfo(userId, adminId, body);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Patch('registered-users/:id/address')
  @ApiOperation({ summary: 'Edit manually entered vendor address (Admin only)' })
  async updateVendorAddress(
    @Param('id') userId: string,
    @CurrentUser('id') adminId: string,
    @Body() body: { address1?: string; address2?: string },
  ) {
    return this.moderationService.updateVendorAddress(userId, adminId, body);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Patch('registered-users/:id/review')
  @ApiOperation({ summary: 'Approve or reject a registered user (Admin only)' })
  async reviewRegisteredUser(
    @Param('id') userId: string,
    @CurrentUser('id') adminId: string,
    @Body() body: { action: 'APPROVE' | 'REJECT'; reason?: string },
  ) {
    return this.moderationService.reviewRegisteredUser(userId, adminId, body.action, body.reason);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Delete('registered-users/:id')
  @ApiOperation({ summary: 'Remove a registered user account (Admin only)' })
  async removeRegisteredUser(@Param('id') userId: string, @CurrentUser('id') adminId: string) {
    return this.moderationService.removeRegisteredUser(userId, adminId);
  }
}
