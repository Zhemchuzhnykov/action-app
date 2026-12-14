import type { Notification, NotificationChannel } from '@app/contracts';

/** Port implemented by every delivery channel. */
export abstract class NotificationSender {
  abstract readonly channel: NotificationChannel;
  abstract send(notification: Notification): Promise<void>;
}

export const NOTIFICATION_CHANNELS = Symbol('NOTIFICATION_CHANNELS');
