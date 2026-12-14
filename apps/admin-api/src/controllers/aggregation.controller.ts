import { Body, Get, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';
import { InjectServiceClient, ServiceClient } from '@app/common';
import {
  AggregationPatterns,
  ParserPatterns,
  ServiceName,
  type AggregationSource,
  type ParsedCastingCard,
} from '@app/contracts';
import { AdminController } from '../admin-controller.decorator';

class ParsePreviewDto {
  @ApiProperty({
    example: 'Кастинг! Шукаємо актрису 20-30 років, Київ, оплата 300$. Дедлайн 15.02',
  })
  @IsString()
  @Length(10, 5000)
  text: string;
}

/** Tools for the ingestion pipeline (services 8 and 9), which has no public API. */
@AdminController('aggregation')
export class AggregationAdminController {
  constructor(
    @InjectServiceClient(ServiceName.AGGREGATION) private readonly aggregation: ServiceClient,
    @InjectServiceClient(ServiceName.PARSER) private readonly parser: ServiceClient,
  ) {}

  @Get('sources')
  sources(): Promise<AggregationSource[]> {
    return this.aggregation.send(AggregationPatterns.LIST_SOURCES, {});
  }

  @Post('run')
  @HttpCode(202)
  @ApiOperation({ summary: 'Crawl all enabled sources now (instead of waiting for the scheduler)' })
  runNow(): Promise<{ queued: number }> {
    return this.aggregation.send(AggregationPatterns.RUN_NOW, {});
  }

  @Post('parser/preview')
  @HttpCode(200)
  @ApiOperation({ summary: 'See what the parser extracts from a raw post (nothing is saved)' })
  preview(@Body() dto: ParsePreviewDto): Promise<ParsedCastingCard> {
    return this.parser.send(ParserPatterns.PARSE_TEXT, { text: dto.text });
  }
}
