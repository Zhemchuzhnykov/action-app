import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsString, Length, MaxLength, MinLength } from 'class-validator';
import { SELF_SERVICE_ROLES, UserRole } from '../enums';

export class RegisterDto {
  @ApiProperty({ example: 'alice@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'correct-horse-battery', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @ApiProperty({ example: 'Alice Kovalenko' })
  @IsString()
  @Length(2, 80)
  displayName: string;

  // Admins are never created through public sign-up, so only the
  // self-service roles are accepted here.
  @ApiProperty({ enum: SELF_SERVICE_ROLES, example: UserRole.ACTOR })
  @IsIn(SELF_SERVICE_ROLES)
  role: UserRole;
}

export class LoginDto {
  @ApiProperty({ example: 'alice@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'correct-horse-battery' })
  @IsString()
  @MinLength(1)
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @MinLength(10)
  refreshToken: string;
}
