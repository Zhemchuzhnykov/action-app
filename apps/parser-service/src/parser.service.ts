import { Injectable, Logger } from '@nestjs/common';
import { EventBus } from '@app/common';
import { Events, type ParsedCastingCard, type RawPost } from '@app/contracts';
import { CastingTextParser } from './casting-text.parser';
import { DedupStore } from './dedup.store';

@Injectable()
export class ParserService {
  private readonly logger = new Logger(ParserService.name);

  constructor(
    private readonly parser: CastingTextParser,
    private readonly dedup: DedupStore,
    private readonly events: EventBus,
  ) {}

  /** Admin preview: what would the parser extract from this text? */
  preview(text: string): ParsedCastingCard {
    return this.parser.parse(text);
  }

  async handleIngestedPost(post: RawPost): Promise<void> {
    const card = this.parser.parse(post.text, post.url);
    if (await this.dedup.checkAndRemember(card.fingerprint)) {
      this.logger.log(`Duplicate skipped: "${card.title}" (from ${post.sourceKind})`);
      return;
    }
    await this.events.publish(Events.CASTING_EXTRACTED, { card, post });
  }
}
