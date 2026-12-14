import { Inject, Injectable, Logger, NotFoundException, type OnModuleInit } from '@nestjs/common';
import { EventBus, JobQueue, nowIso, type Job } from '@app/common';
import { Events, type AggregationSource } from '@app/contracts';
import { SOURCE_CONNECTORS, type SourceConnector } from './connectors/source-connector';
import { SourcesRepository } from './sources.repository';

export interface CrawlJob {
  sourceId: string;
}

export const CRAWL_QUEUE = Symbol('CRAWL_QUEUE');

@Injectable()
export class AggregationService implements OnModuleInit {
  private readonly logger = new Logger(AggregationService.name);

  constructor(
    private readonly sources: SourcesRepository,
    private readonly events: EventBus,
    // Tokens that are not classes (Symbols here) need an explicit @Inject().
    @Inject(SOURCE_CONNECTORS) private readonly connectors: SourceConnector[],
    @Inject(CRAWL_QUEUE) private readonly queue: JobQueue<CrawlJob>,
  ) {}

  /** LIFECYCLE HOOK: register the queue worker once the module is ready. */
  onModuleInit(): void {
    this.queue.process((job) => this.crawl(job));
  }

  listSources(): Promise<AggregationSource[]> {
    return this.sources.findMany();
  }

  /** Puts one crawl job per enabled source on the queue. */
  async enqueueAll(reason: string): Promise<{ queued: number }> {
    const enabled = await this.sources.findMany((s) => s.enabled);
    for (const source of enabled) {
      await this.queue.add(`crawl:${source.kind}`, { sourceId: source.id });
    }
    this.logger.log(`Queued ${enabled.length} crawl job(s) (${reason})`);
    return { queued: enabled.length };
  }

  /** The queue WORKER: fetch posts from one source and publish them. */
  private async crawl(job: Job<CrawlJob>): Promise<void> {
    const source = await this.sources.findById(job.data.sourceId);
    if (!source) throw new NotFoundException(`Source ${job.data.sourceId} not found`);
    const connector = this.connectors.find((c) => c.kind === source.kind);
    if (!connector) {
      this.logger.warn(`No connector registered for ${source.kind}`);
      return;
    }
    const posts = await connector.fetchNewPosts(source, source.lastRunAt);
    for (const post of posts) {
      await this.events.publish(Events.POST_INGESTED, { post });
    }
    source.lastRunAt = nowIso();
    await this.sources.save(source);
  }
}
