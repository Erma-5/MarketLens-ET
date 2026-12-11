import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class GoogleAuthDto {
  @ApiProperty({ description: 'Google ID token (from Google Identity Services)', required: false })
  @IsOptional()
  @IsString()
  idToken?: string;

  @ApiProperty({ description: 'Google email (used when completing profile or dev fallback)', required: false })
  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid Google email address.' })
  @MaxLength(120)
  email?: string;

  @ApiProperty({ description: 'Full name from Google account', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  displayName?: string;

  @ApiProperty({ description: 'Google subject ID', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  googleId?: string;

  @ApiProperty({ description: 'Account role (USER or VENDOR) when completing registration', required: false })
  @IsOptional()
  @IsIn(['USER', 'VENDOR'], {
    message: 'Invalid account role. A proper role (Customer / Shopper or Vendor / Shop Owner) must be selected.',
  })
  role?: 'USER' | 'VENDOR';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  businessName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  contactPhone?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address1?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address2?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isCustomAddress1?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isCustomAddress2?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  mapLink?: string;
}
