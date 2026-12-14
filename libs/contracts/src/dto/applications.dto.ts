import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApplicationStatus } from '../enums';

export class ApplyDto {
  @ApiPropertyOptional({ example: 'I played a similar role in "Spring Rain" (2025).' })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  coverLetter?: string;
}

/** Statuses a person can move an application to ("submitted" is only the start). */
export const SETTABLE_APPLICATION_STATUSES = [
  ApplicationStatus.SHORTLISTED,
  ApplicationStatus.ACCEPTED,
  ApplicationStatus.REJECTED,
  ApplicationStatus.WITHDRAWN,
];

export class ChangeApplicationStatusDto {
  @ApiProperty({ enum: SETTABLE_APPLICATION_STATUSES, example: ApplicationStatus.SHORTLISTED })
  @IsIn(SETTABLE_APPLICATION_STATUSES)
  status: ApplicationStatus;
}
