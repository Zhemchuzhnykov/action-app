/**
 * parser-service: turns free-text posts into structured casting cards,
 * normalises role/location/date, and drops duplicates.
 *
 * Its pieces are separate providers (parser, normaliser, dedup store) so each
 * can evolve alone: the rule-based CastingTextParser can later be replaced by
 * an NLP/LLM-based extractor by changing one `useClass`.
 */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { CastingTextParser, RuleBasedCastingTextParser } from './casting-text.parser';
import { DedupStore, InMemoryDedupStore } from './dedup.store';
import { Normaliser } from './normaliser';
import { ParserController } from './parser.controller';
import { ParserService } from './parser.service';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.PARSER }),
    HealthModule.register(ServiceName.PARSER),
  ],
  controllers: [ParserController],
  providers: [
    ParserService,
    Normaliser,
    { provide: CastingTextParser, useClass: RuleBasedCastingTextParser },
    { provide: DedupStore, useClass: InMemoryDedupStore },
  ],
})
export class ParserModule {}
