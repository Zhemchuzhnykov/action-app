import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import { RecommendationPatterns, ServiceName, type FeedItem } from '@app/contracts';

/** A DTO used only by this gateway can live next to its controller. */
class FeedQueryDto {
  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

@ApiTags('discovery')
@ApiBearerAuth()
@Controller('feed')
export class FeedController {
  constructor(
    @InjectServiceClient(ServiceName.RECOMMENDATION)
    private readonly recommendations: ServiceClient,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Recommended castings for me (boost-aware ranking)' })
  feed(@CurrentUser('id') userId: string, @Query() query: FeedQueryDto): Promise<FeedItem[]> {
    return this.recommendations.send(RecommendationPatterns.FEED, { userId, limit: query.limit });
  }
}
