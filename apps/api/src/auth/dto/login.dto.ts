import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'abebe@example.com', description: 'Contributor email' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: 'SuperSecure@123', description: 'Password' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}
