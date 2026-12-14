import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { MediaKind } from '../enums';

export class MediaLinkDto {
  @ApiProperty({ enum: MediaKind })
  @IsEnum(MediaKind)
  kind: MediaKind;

  @ApiProperty({ example: 'https://vimeo.com/123456' })
  @IsUrl()
  url: string;

  @ApiPropertyOptional({ example: 'Showreel 2026' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  title?: string;
}

/** Every field is optional: PATCH semantics (send only what changes). */
export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Alice Kovalenko' })
  @IsOptional()
  @IsString()
  @Length(2, 80)
  displayName?: string;

  @ApiPropertyOptional({ example: 'Theatre-trained actress, 5 years of stage experience.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bio?: string;

  @ApiPropertyOptional({ example: 'Kyiv' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  location?: string;

  @ApiPropertyOptional({ example: ['stage combat', 'horse riding', 'English'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  skills?: string[];

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  ageMin?: number;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  ageMax?: number;

  // Nested objects need BOTH decorators: @ValidateNested() validates them, and
  // @Type() tells class-transformer which class to instantiate for each item.
  @ApiPropertyOptional({ type: [MediaLinkDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => MediaLinkDto)
  mediaLinks?: MediaLinkDto[];
}
