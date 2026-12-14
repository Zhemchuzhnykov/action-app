/**
 * In-app: the notification is already stored (the client can GET it). Here we
 * also announce it so messaging-service pushes it live over the WebSocket.
 */
import { Injectable } from '@nestjs/common';
import { EventBus } from '@app/common';
import { Events, NotificationChannel, type Notification } from '@app/contracts';
import { NotificationSender } from './notification-sender';

@Injectable()
export class InAppChannel extends NotificationSender {
  readonly channel = NotificationChannel.IN_APP;

  constructor(private readonly events: EventBus) {
    super();
  }

  async send(notification: Notification): Promise<void> {
    await this.events.publish(Events.IN_APP_NOTIFICATION_CREATED, { notification });
  }
}
