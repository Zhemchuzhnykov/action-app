import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  Min,
} from 'class-validator';
import { PayType, UserRole } from '../enums';
import { PaginationQueryDto } from './common.dto';

export class CreateCastingDto {
  @ApiProperty({ example: 'Lead actress (20-30) for a short drama' })
  @IsString()
  @Length(5, 120)
  title: string;

  @ApiProperty({ example: 'We are looking for a lead actress for a 15-minute drama.' })
  @IsString()
  @Length(10, 5000)
  description: string;

  @ApiProperty({ enum: UserRole, example: UserRole.ACTOR })
  @IsEnum(UserRole)
  roleType: UserRole;

  @ApiPropertyOptional({ example: ['Age 20-30', 'Fluent Ukrainian'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  requirements?: string[];

  @ApiPropertyOptional({ example: 'Kyiv' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  location?: string;

  @ApiProperty({ enum: PayType, example: PayType.PAID })
  @IsEnum(PayType)
  payType: PayType;

  @ApiPropertyOptional({ example: 300, description: 'Amount in USD' })
  @IsOptional()
  @IsInt()
  @Min(0)
  payAmount?: number;

  @ApiPropertyOptional({ example: '2027-01-31' })
  @IsOptional()
  @IsDateString()
  deadline?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  projectId?: string;
}

export class ListCastingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: UserRole })
  @IsOptional()
  @IsEnum(UserRole)
  roleType?: UserRole;

  @ApiPropertyOptional({ example: 'Kyiv' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ enum: PayType })
  @IsOptional()
  @IsEnum(PayType)
  payType?: PayType;
}
