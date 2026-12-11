import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Abebe Bikila', description: 'Full name' })
  @IsString({ message: 'Full name must be a valid text value.' })
  @IsNotEmpty({ message: 'Full name is required.' })
  @MinLength(2, { message: 'Full name must be at least 2 characters.' })
  @MaxLength(80, { message: 'Full name cannot exceed 80 characters.' })
  displayName!: string;

  @ApiProperty({ example: 'abebe@example.com', description: 'Email address' })
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  @IsNotEmpty({ message: 'Email address is required.' })
  @MaxLength(120, { message: 'Email address cannot exceed 120 characters.' })
  email!: string;

  @ApiProperty({ example: 'SuperSecure@123', description: 'Password (min 8 characters)' })
  @IsString({ message: 'Password must be a valid string.' })
  @IsNotEmpty({ message: 'Password is required.' })
  @MinLength(8, { message: 'Password must be at least 8 characters long.' })
  @MaxLength(128, { message: 'Password cannot exceed 128 characters.' })
  password!: string;

  @ApiProperty({ example: 'SuperSecure@123', description: 'Repeat password (Vendors)', required: false })
  @IsOptional()
  @IsString({ message: 'Repeat password must be a valid string.' })
  confirmPassword?: string;

  @ApiProperty({ example: 'USER', description: 'Account role (USER or VENDOR)' })
  @IsNotEmpty({ message: 'Account role is required. Please choose Customer / Shopper or Vendor / Shop Owner.' })
  @IsIn(['USER', 'VENDOR'], {
    message: 'Invalid account role. A proper role (Customer / Shopper or Vendor / Shop Owner) must be selected.',
  })
  role!: 'USER' | 'VENDOR';

  @ApiProperty({ example: 'Biruk Electronics', description: 'Business / Shop Name (Vendors only)', required: false })
  @IsOptional()
  @IsString({ message: 'Business / Shop name must be text.' })
  @MaxLength(120, { message: 'Business / Shop name cannot exceed 120 characters.' })
  businessName?: string;

  @ApiProperty({ example: '+251911456789', description: 'Business Phone (Vendors only)', required: false })
  @IsOptional()
  @IsString({ message: 'Business phone number must be text.' })
  @MaxLength(40, { message: 'Business phone number cannot exceed 40 characters.' })
  contactPhone?: string;

  @ApiProperty({ example: 'Merkato, Addis Ketema, Addis Ababa', description: 'Primary address (Vendors)', required: false })
  @IsOptional()
  @IsString({ message: 'Primary address must be text.' })
  @MaxLength(255, { message: 'Primary address cannot exceed 255 characters.' })
  address1?: string;

  @ApiProperty({ example: 'Bole Medhanialem, Addis Ababa', description: 'Secondary address (Vendors, optional)', required: false })
  @IsOptional()
  @IsString({ message: 'Secondary address must be text.' })
  @MaxLength(255, { message: 'Secondary address cannot exceed 255 characters.' })
  address2?: string;

  @ApiProperty({ description: 'Whether address1 was manually entered', required: false })
  @IsOptional()
  @IsBoolean()
  isCustomAddress1?: boolean;

  @ApiProperty({ description: 'Whether address2 was manually entered', required: false })
  @IsOptional()
  @IsBoolean()
  isCustomAddress2?: boolean;

  @ApiProperty({ example: 'https://maps.google.com/?q=9.03,38.74', description: 'Location / Map link', required: false })
  @IsOptional()
  @IsString({ message: 'Map link must be a valid URL string.' })
  @MaxLength(500, { message: 'Map link cannot exceed 500 characters.' })
  mapLink?: string;
}
