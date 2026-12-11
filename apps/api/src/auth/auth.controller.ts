import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Res,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setAuthCookie(res: Response, token: string) {
    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('marketlens_token', token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    });
  }

  @Public()
  @Get('addresses')
  @ApiOperation({ summary: 'Get saved business address picklist for vendor registration' })
  async getAddresses() {
    return this.authService.getAddressPicklist();
  }

  @Public()
  @Get('google/config')
  @ApiOperation({ summary: 'Get Google OAuth client configuration' })
  async getGoogleConfig() {
    const clientId = process.env.GOOGLE_CLIENT_ID || null;
    return { enabled: Boolean(clientId), clientId };
  }

  @Public()
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate or register via Google account with required profile fields' })
  async googleAuth(@Body() dto: GoogleAuthDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.googleAuth(dto);
    if (!result.requiresProfileCompletion && result.token) {
      this.setAuthCookie(res, result.token);
    }
    return result;
  }

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new contributor account' })
  @ApiResponse({ status: 201, description: 'User successfully registered' })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.register(dto);
    this.setAuthCookie(res, result.token);
    return {
      message: 'Registration successful',
      user: result.user,
      token: result.token,
    };
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user with credentials' })
  @ApiResponse({ status: 200, description: 'Authentication successful' })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto);
    this.setAuthCookie(res, result.token);
    return {
      message: 'Login successful',
      user: result.user,
      token: result.token,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clear session cookies and log out' })
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('marketlens_token', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });
    return { message: 'Logged out successfully' };
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current authenticated user session' })
  async getMe(@CurrentUser() user: any) {
    return { user };
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current authenticated user profile' })
  async updateMyProfile(
    @CurrentUser('id') userId: string,
    @Body()
    body: {
      displayName?: string;
      email?: string;
      mapLink?: string;
      businessName?: string;
      contactPhone?: string;
      address1?: string;
      address2?: string;
    },
  ) {
    const user = await this.authService.updateMyProfile(userId, body);
    return { message: 'Profile updated successfully', user };
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Update user notification preferences' })
  async updatePreferences(
    @CurrentUser('id') userId: string,
    @Body() body: { smsAlerts?: boolean; emailAlerts?: boolean; pushAlerts?: boolean },
  ) {
    const updated = await this.authService.updatePreferences(userId, body);
    return { message: 'Preferences updated successfully', user: updated };
  }
}
