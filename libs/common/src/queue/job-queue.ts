/**
 * =============================================================================
 *  JOB QUEUE "port" + in-memory "adapter"
 * =============================================================================
 * Background work (crawling sources, transcoding videos) should not run inside
 * a request. It goes to a queue and a worker processes it with retries.
 *
 * Production choice for NestJS: BullMQ on Redis via @nestjs/bullmq
 * (`@InjectQueue('crawl')` to add jobs, a `@Processor('crawl')` class to handle
 * them). Until Redis exists, this tiny in-memory queue with the same idea (add,
 * process, retry) keeps the code shape right.
 *
 * Queues are registered with a FACTORY PROVIDER and a token, for example:
 *   { provide: CRAWL_QUEUE, useFactory: () => new InMemoryJobQueue<CrawlJob>('crawl') }
 */
import { Logger } from '@nestjs/common';
import { newId, nowIso } from '../utils/ids';

export interface Job<T> {
  id: string;
  name: string;
  data: T;
  attempts: number;
  enqueuedAt: string;
}

export type JobHandler<T> = (job: Job<T>) => Promise<void>;

export abstract class JobQueue<T> {
  abstract add(name: string, data: T): Promise<Job<T>>;
  /** Registers the worker function. Call once, usually in onModuleInit(). */
  abstract process(handler: JobHandler<T>): void;
  abstract size(): number;
}

export class InMemoryJobQueue<T> extends JobQueue<T> {
  private readonly logger: Logger;
  private readonly pending: Job<T>[] = [];
  private handler?: JobHandler<T>;
  private draining = false;

  constructor(
    readonly queueName: string,
    private readonly options = { maxAttempts: 3, retryDelayMs: 1000 },
  ) {
    super();
    this.logger = new Logger(`Queue:${queueName}`);
  }

  async add(name: string, data: T): Promise<Job<T>> {
    const job: Job<T> = { id: newId(), name, data, attempts: 0, enqueuedAt: nowIso() };
    this.pending.push(job);
    setImmediate(() => void this.drain());
    return job;
  }

  process(handler: JobHandler<T>): void {
    this.handler = handler;
    setImmediate(() => void this.drain());
  }

  size(): number {
    return this.pending.length;
  }

  private async drain(): Promise<void> {
    if (this.draining || !this.handler) return;
    this.draining = true;
    try {
      let job: Job<T> | undefined;
      while ((job = this.pending.shift())) {
        job.attempts += 1;
        try {
          await this.handler(job);
        } catch (err) {
          if (job.attempts < this.options.maxAttempts) {
            this.logger.warn(`Job "${job.name}" failed (attempt ${job.attempts}), retrying`);
            const retry = job;
            setTimeout(() => {
              this.pending.push(retry);
              void this.drain();
            }, this.options.retryDelayMs);
          } else {
            this.logger.error(`Job "${job.name}" failed permanently: ${(err as Error).message}`);
          }
        }
      }
    } finally {
      this.draining = false;
    }
  }
}
