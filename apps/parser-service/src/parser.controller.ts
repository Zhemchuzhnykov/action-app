import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { Events, ParserPatterns, type DomainEvent, type ParsedCastingCard } from '@app/contracts';
import { ParserService } from './parser.service';

@Controller()
export class ParserController {
  constructor(private readonly parserService: ParserService) {}

  @MessagePattern(ParserPatterns.PARSE_TEXT)
  parseText(@Payload('text') text: string): ParsedCastingCard {
    return this.parserService.preview(text);
  }

  @EventPattern(Events.POST_INGESTED)
  async onPostIngested(@Payload() event: DomainEvent<typeof Events.POST_INGESTED>) {
    await this.parserService.handleIngestedPost(event.payload.post);
  }
}
