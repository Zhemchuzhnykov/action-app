import { Logger } from '@nestjs/common';
import { newId, nowIso } from '@app/common';
import type { AggregationSource, AggregationSourceKind, RawPost } from '@app/contracts';
import { SAMPLE_POSTS } from './sample-posts';
import { SourceConnector } from './source-connector';

/**
 * Shared behaviour of the development connectors: each crawl "finds" one post
 * from SAMPLE_POSTS. Replace a subclass with a real API client later.
 */
export abstract class FakeConnectorBase extends SourceConnector {
  abstract override readonly kind: AggregationSourceKind;
  protected readonly logger = new Logger(this.constructor.name);
  private cursor = 0;

  async fetchNewPosts(source: AggregationSource): Promise<RawPost[]> {
    const text = SAMPLE_POSTS[(this.cursor + this.offset()) % SAMPLE_POSTS.length];
    this.cursor += 1;
    const externalId = `${source.handle}#${this.cursor}`;
    this.logger.log(`(fake) fetched 1 post from ${source.name}`);
    return [
      {
        id: newId(),
        sourceId: source.id,
        sourceKind: this.kind,
        externalId,
        text,
        url: `https://example.test/${encodeURIComponent(externalId)}`,
        postedAt: nowIso(),
      },
    ];
  }

  /** Each connector starts at a different sample so crawls look varied. */
  protected abstract offset(): number;
}
