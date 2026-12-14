import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel, type Notification } from '@app/contracts';
import { NotificationSender } from './notification-sender';

/**
 * Development stand-in: logs instead of sending. The real implementation will
 * call FCM (Android) / APNs (iOS) (credentials via ConfigService, e.g. PUSH_PROVIDER).
 */
@Injectable()
export class PushChannel extends NotificationSender {
  readonly channel = NotificationChannel.PUSH;
  private readonly logger = new Logger(PushChannel.name);

  async send(notification: Notification): Promise<void> {
    this.logger.log(`(fake push) to user ${notification.userId}: "${notification.title}"`);
  }
}
