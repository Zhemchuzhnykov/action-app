/** Checks every minute for expired boosts (see @Cron in aggregation-service). */
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EntitlementsService } from './entitlements.service';

@Injectable()
export class BoostExpiryScheduler {
  private readonly logger = new Logger(BoostExpiryScheduler.name);

  constructor(private readonly entitlements: EntitlementsService) {}

  @Cron(CronExpression.EVERY_MINUTE, { name: 'boost-expiry' })
  async expireBoosts(): Promise<void> {
    const expired = await this.entitlements.expireDueBoosts();
    if (expired > 0) this.logger.log(`${expired} boost(s) expired`);
  }
}
