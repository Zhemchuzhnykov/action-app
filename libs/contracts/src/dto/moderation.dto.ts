import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';
import { ContentType, ModerationDecision } from '../enums';

export class CreateReportDto {
  @ApiProperty({ enum: ContentType })
  @IsEnum(ContentType)
  targetType: ContentType;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId: string;

  @ApiProperty({ example: 'Asks for a "registration fee" before the audition.' })
  @IsString()
  @Length(5, 1000)
  reason: string;
}

export class ModerationDecisionDto {
  @ApiProperty({ enum: ModerationDecision })
  @IsEnum(ModerationDecision)
  decision: ModerationDecision;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class BlockUserDto {
  @ApiProperty({ example: 'Repeated scam castings' })
  @IsString()
  @Length(3, 500)
  reason: string;
}
