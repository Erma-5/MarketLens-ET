import { Controller, Get, Patch, Post, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { EmailService } from './email.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

class UpdateEmailPreferencesDto {
  @IsOptional()
  @IsBoolean()
  smsAlerts?: boolean;

  @IsOptional()
  @IsBoolean()
  emailAlerts?: boolean;

  @IsOptional()
  @IsBoolean()
  pushAlerts?: boolean;

  @IsOptional()
  @IsBoolean()
  emailPrefNewMessage?: boolean;

  @IsOptional()
  @IsBoolean()
  emailPrefOfferUpdates?: boolean;

  @IsOptional()
  @IsBoolean()
  emailPrefListings?: boolean;

  @IsOptional()
  @IsBoolean()
  emailPrefAnnouncements?: boolean;
}

@ApiTags('Email & Notification Preferences')
@Controller('email')
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Get('preferences')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user email and notification preferences' })
  async getPreferences(@CurrentUser('id') userId: string) {
    return this.emailService.getUserPreferences(userId);
  }

  @Patch('preferences')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update non-essential email notification preferences' })
  async updatePreferences(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateEmailPreferencesDto,
  ) {
    return this.emailService.updateUserPreferences(userId, dto);
  }

  @Get('history')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user email notification delivery history' })
  async getHistory(
    @CurrentUser('id') userId: string,
    @Query('limit') limit?: number,
  ) {
    return this.emailService.getUserEmailHistory(userId, limit ? Number(limit) : 30);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Post('retry-failed')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Retry failed email notifications' })
  async retryFailed() {
    return this.emailService.retryFailedEmails();
  }
}
