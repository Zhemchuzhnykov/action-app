/**
 * =============================================================================
 *  AppModule - root module of the API gateway
 * =============================================================================
 * New concepts here:
 *
 *  - APP_GUARD / APP_INTERCEPTOR / APP_PIPE / APP_FILTER: special tokens from
 *    @nestjs/core. Registering a provider under them makes it GLOBAL (applied to
 *    every route) while still being created by the DI container, so it can
 *    inject dependencies (JwtAuthGuard needs JwtService and Reflector).
 *    Compare with app.useGlobalPipes(new X()) in main.ts, which creates the
 *    instance yourself, outside DI.
 *    Global guards run in the order they are listed below.
 *
 *  - NestModule.configure(consumer): where class-based MIDDLEWARE is attached
 *    to routes.
 *
 *  - ThrottlerModule (@nestjs/throttler): rate limiting. The ThrottlerGuard
 *    counts requests per client IP: at most `limit` per `ttl` milliseconds,
 *    then 429 Too Many Requests. Storage is in memory; use a Redis storage
 *    when you run several gateway instances.
 */
import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { JwtAuthGuard, JwtSharedModule, RolesGuard, SharedConfigModule } from '@app/common';
import { AnalyticsModule } from './analytics/analytics.module';
import { ApplicationsModule } from './applications/applications.module';
import { AuthModule } from './auth/auth.module';
import { BookmarksModule } from './bookmarks/bookmarks.module';
import { CastingsModule } from './castings/castings.module';
import { DiscoveryModule } from './discovery/discovery.module';
import { HealthModule } from './health/health.module';
import { MediaModule } from './media/media.module';
import { MessagingModule } from './messaging/messaging.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PaymentsModule } from './payments/payments.module';
import { ProjectsModule } from './projects/projects.module';
import { TrustModule } from './trust/trust.module';
import { UsersModule } from './users/users.module';
import { RequestLoggerMiddleware } from './middleware/request-logger.middleware';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    JwtSharedModule.register(),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 300 }]),
    // Feature modules (one per domain). Each one is a thin HTTP facade that
    // validates input, reads the user from the JWT and forwards to a service.
    HealthModule,
    AuthModule, // 1  auth
    UsersModule, // 2  user & profile
    ProjectsModule, // 3  projects & teams
    CastingsModule, // 4  castings
    ApplicationsModule, // 5  applications
    MessagingModule, // 6  messaging (REST part; real-time is on messaging-service)
    BookmarksModule, // 7  bookmarks & saved searches
    TrustModule, // 10-12 verification, reports, reviews
    DiscoveryModule, // 13-14 search & feed
    NotificationsModule, // 15 notifications
    PaymentsModule, // 16-17 payments, webhooks, entitlements
    MediaModule, // 18 media
    AnalyticsModule, // 19 analytics
    // Aggregation/parser (8-9) have no public API; admin tools for them,
    // moderation and the back office (20) live in the separate admin-api app.
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard }, // 1. rate limit
    { provide: APP_GUARD, useClass: JwtAuthGuard }, // 2. who are you?
    { provide: APP_GUARD, useClass: RolesGuard }, // 3. are you allowed?
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // '*path' = every route (path-to-regexp v8 syntax used by Express 5).
    consumer.apply(RequestLoggerMiddleware).forRoutes('*path');
  }
}
