import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, Length } from 'class-validator';

export class TrackEventDto {
  @ApiProperty({ example: 'casting_viewed' })
  @IsString()
  @Length(2, 64)
  name: string;

  @ApiPropertyOptional({ example: { castingId: '...', from: 'feed' } })
  @IsOptional()
  @IsObject()
  properties?: Record<string, unknown>;
}
