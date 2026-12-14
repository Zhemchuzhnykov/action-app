/**
 * entitlements-service: what premium unlocks, and boost lifetimes.
 *
 * Payments says "money arrived"; entitlements decides "what this user may do".
 * Keeping them apart means pricing changes, promo codes or a second payment
 * provider never touch the feature rules.
 */
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { BoostExpiryScheduler } from './boost-expiry.scheduler';
import { EntitlementsController } from './entitlements.controller';
import {
  BoostsRepository,
  InMemoryBoostsRepository,
  InMemorySubscriptionsRepository,
  SubscriptionsRepository,
} from './entitlements.repository';
import { EntitlementsService } from './entitlements.service';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.ENTITLEMENTS }),
    HealthModule.register(ServiceName.ENTITLEMENTS),
    ScheduleModule.forRoot(),
  ],
  controllers: [EntitlementsController],
  providers: [
    EntitlementsService,
    BoostExpiryScheduler,
    { provide: SubscriptionsRepository, useClass: InMemorySubscriptionsRepository },
    { provide: BoostsRepository, useClass: InMemoryBoostsRepository },
  ],
})
export class EntitlementsModule {}
