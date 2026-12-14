/**
 * Root module of the admin API. Same building blocks as the gateway:
 * config, JWT verification, clients for the services it manages, and
 * global guards. There is no ThrottlerModule: the back office has few users
 * and is expected to sit behind a VPN.
 */
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import {
  JwtAuthGuard,
  JwtSharedModule,
  RolesGuard,
  ServiceClientsModule,
  SharedConfigModule,
} from '@app/common';
import { ServiceName } from '@app/contracts';
import { AggregationAdminController } from './controllers/aggregation.controller';
import { AnalyticsAdminController } from './controllers/analytics.controller';
import { AdminHealthController } from './controllers/health.controller';
import { ModerationAdminController } from './controllers/moderation.controller';
import { UsersAdminController } from './controllers/users.controller';
import { VerificationAdminController } from './controllers/verification.controller';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    JwtSharedModule.register(),
    // One registration for all the services the back office talks to.
    ServiceClientsModule.register([
      ServiceName.MODERATION,
      ServiceName.VERIFICATION,
      ServiceName.AGGREGATION,
      ServiceName.PARSER,
      ServiceName.ANALYTICS,
    ]),
  ],
  controllers: [
    AdminHealthController,
    ModerationAdminController,
    VerificationAdminController,
    UsersAdminController,
    AggregationAdminController,
    AnalyticsAdminController,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard }, // who are you?
    { provide: APP_GUARD, useClass: RolesGuard }, // are you an admin?
  ],
})
export class AdminModule {}
