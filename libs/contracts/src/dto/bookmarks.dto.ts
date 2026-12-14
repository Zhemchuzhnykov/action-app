import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  ValidateNested,
} from 'class-validator';
import { ContentType } from '../enums';
import { SearchQueryDto } from './search.dto';

export class CreateBookmarkDto {
  @ApiProperty({ enum: ContentType, example: ContentType.CASTING })
  @IsEnum(ContentType)
  targetType: ContentType;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId: string;
}

export class CreateSavedSearchDto {
  @ApiProperty({ example: 'Paid actor castings in Kyiv' })
  @IsString()
  @Length(2, 80)
  name: string;

  @ApiProperty({ type: SearchQueryDto })
  @ValidateNested()
  @Type(() => SearchQueryDto)
  query: SearchQueryDto;

  @ApiPropertyOptional({ default: true, description: 'Notify me about new matches' })
  @IsOptional()
  @IsBoolean()
  notify?: boolean;
}
