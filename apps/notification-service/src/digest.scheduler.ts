/**
 * Daily and weekly email digests. See aggregation-service's scheduler for the
 * @Cron explanation. A custom cron string is used for the weekly job:
 * "0 0 9 * * 1" = second 0, minute 0, hour 9, any day, any month, Monday.
 */
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DigestFrequency } from '@app/contracts';
import { NotificationService } from './notification.service';

@Injectable()
export class DigestScheduler {
  private readonly logger = new Logger(DigestScheduler.name);

  constructor(private readonly notifications: NotificationService) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM, { name: 'daily-digest' })
  sendDaily(): Promise<void> {
    return this.send(DigestFrequency.DAILY);
  }

  @Cron('0 0 9 * * 1', { name: 'weekly-digest' })
  sendWeekly(): Promise<void> {
    return this.send(DigestFrequency.WEEKLY);
  }

  private async send(frequency: DigestFrequency): Promise<void> {
    for (const { userId, items } of await this.notifications.collectDigests(frequency)) {
      if (items.length > 0) {
        // Real version: render a template and send it through EmailChannel.
        this.logger.log(`(fake email) ${frequency} digest for ${userId}: ${items.length} unread`);
      }
    }
  }
}
