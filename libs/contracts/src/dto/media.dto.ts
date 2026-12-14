import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsString, Length, Matches, Min } from 'class-validator';
import { MediaKind } from '../enums';

export class RequestUploadDto {
  @ApiProperty({ enum: MediaKind, example: MediaKind.PHOTO })
  @IsEnum(MediaKind)
  kind: MediaKind;

  @ApiProperty({ example: 'headshot.jpg' })
  @IsString()
  @Length(1, 200)
  fileName: string;

  @ApiProperty({ example: 'image/jpeg' })
  @Matches(/^[a-z]+\/[a-z0-9.+-]+$/i, { message: 'contentType must be a MIME type' })
  contentType: string;

  @ApiProperty({ example: 2_500_000 })
  @IsInt()
  @Min(1)
  sizeBytes: number;
}
