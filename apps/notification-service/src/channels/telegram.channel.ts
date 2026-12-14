import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel, type Notification } from '@app/contracts';
import { NotificationSender } from './notification-sender';

/**
 * Development stand-in: logs instead of sending. The real implementation will
 * call the Telegram Bot API (credentials via ConfigService, e.g. TELEGRAM_BOT_TOKEN).
 */
@Injectable()
export class TelegramChannel extends NotificationSender {
  readonly channel = NotificationChannel.TELEGRAM;
  private readonly logger = new Logger(TelegramChannel.name);

  async send(notification: Notification): Promise<void> {
    this.logger.log(`(fake telegram) to user ${notification.userId}: "${notification.title}"`);
  }
}
