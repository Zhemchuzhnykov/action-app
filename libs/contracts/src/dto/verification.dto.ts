import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { VerificationKind } from '../enums';

export class SubmitVerificationDto {
  @ApiProperty({ enum: VerificationKind, example: VerificationKind.LINKS })
  @IsEnum(VerificationKind)
  kind: VerificationKind;

  @ApiProperty({ example: ['https://www.imdb.com/name/nm0000001/', 'https://instagram.com/alice'] })
  @IsArray()
  @ArrayMaxSize(10)
  @IsUrl({}, { each: true })
  links: string[];
}

export class VerificationDecisionDto {
  @ApiProperty()
  @IsBoolean()
  approve: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
