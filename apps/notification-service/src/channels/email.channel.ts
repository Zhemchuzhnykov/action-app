import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel, type Notification } from '@app/contracts';
import { NotificationSender } from './notification-sender';

/**
 * Development stand-in: logs instead of sending. The real implementation will
 * call Amazon SES or SendGrid (credentials via ConfigService, e.g. EMAIL_PROVIDER).
 */
@Injectable()
export class EmailChannel extends NotificationSender {
  readonly channel = NotificationChannel.EMAIL;
  private readonly logger = new Logger(EmailChannel.name);

  async send(notification: Notification): Promise<void> {
    this.logger.log(`(fake email) to user ${notification.userId}: "${notification.title}"`);
  }
}
