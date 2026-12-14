import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';
import { ProjectStatus, UserRole } from '../enums';
import { PaginationQueryDto } from './common.dto';

export class CreateProjectDto {
  @ApiProperty({ example: 'Short film "Night Tram"' })
  @IsString()
  @Length(3, 120)
  title: string;

  @ApiProperty({ example: 'A 15-minute drama shot over 4 nights in Kyiv.' })
  @IsString()
  @Length(10, 5000)
  description: string;

  @ApiPropertyOptional({ example: 'Kyiv' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  location?: string;

  @ApiPropertyOptional({ enum: ProjectStatus, default: ProjectStatus.PLANNING })
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;
}

export class AddMemberDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  userId: string;

  @ApiProperty({ example: 'Director of photography' })
  @IsString()
  @Length(2, 80)
  title: string;
}

export class OpenPositionDto {
  @ApiProperty({ example: 'Sound designer' })
  @IsString()
  @Length(2, 80)
  title: string;

  @ApiProperty({ enum: UserRole, example: UserRole.CREW })
  @IsEnum(UserRole)
  role: UserRole;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

// `extends` works with DTOs: the validation rules of the parent are inherited.
export class ListProjectsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ProjectStatus })
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  ownerId?: string;
}
