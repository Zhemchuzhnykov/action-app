/**
 * notification-service: in-app, push, email and Telegram notifications, plus
 * user preferences and digests.
 *
 * Each delivery channel is a separate provider implementing the same abstract
 * class; NOTIFICATION_CHANNELS collects them (the same multi-provider pattern
 * as aggregation-service's connectors). Connecting the real FCM/APNs, SES or
 * SendGrid, or a Telegram bot later means editing one channel class.
 */
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { EmailChannel } from './channels/email.channel';
import { InAppChannel } from './channels/in-app.channel';
import { NOTIFICATION_CHANNELS, type NotificationSender } from './channels/notification-sender';
import { PushChannel } from './channels/push.channel';
import { TelegramChannel } from './channels/telegram.channel';
import { DigestScheduler } from './digest.scheduler';
import { NotificationController } from './notification.controller';
import {
  InMemoryNotificationsRepository,
  InMemoryPreferencesRepository,
  NotificationsRepository,
  PreferencesRepository,
} from './notification.repository';
import { NotificationService } from './notification.service';

const CHANNELS = [InAppChannel, PushChannel, EmailChannel, TelegramChannel];

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.NOTIFICATION }),
    HealthModule.register(ServiceName.NOTIFICATION),
    ScheduleModule.forRoot(),
  ],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    DigestScheduler,
    ...CHANNELS,
    {
      provide: NOTIFICATION_CHANNELS,
      inject: CHANNELS,
      useFactory: (...senders: NotificationSender[]) => senders,
    },
    { provide: NotificationsRepository, useClass: InMemoryNotificationsRepository },
    { provide: PreferencesRepository, useClass: InMemoryPreferencesRepository },
  ],
})
export class NotificationModule {}
