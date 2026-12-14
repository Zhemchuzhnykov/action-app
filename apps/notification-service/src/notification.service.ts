import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { newId, nowIso } from '@app/common';
import {
  DigestFrequency,
  NotificationChannel,
  type Notification,
  type NotificationPreferences,
  type UpdateNotificationPreferencesDto,
} from '@app/contracts';
import { NOTIFICATION_CHANNELS, type NotificationSender } from './channels/notification-sender';
import {
  NotificationsRepository,
  PreferencesRepository,
  type StoredPreferences,
} from './notification.repository';

const defaultPreferences = (userId: string): StoredPreferences => ({
  id: userId,
  userId,
  channels: {
    [NotificationChannel.IN_APP]: true,
    [NotificationChannel.PUSH]: true,
    [NotificationChannel.EMAIL]: true,
    [NotificationChannel.TELEGRAM]: false,
  },
  digest: DigestFrequency.OFF,
});

export interface NotifyInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly notifications: NotificationsRepository,
    private readonly preferences: PreferencesRepository,
    @Inject(NOTIFICATION_CHANNELS) private readonly senders: NotificationSender[],
  ) {}

  /** Creates a notification and delivers it on every channel the user enabled. */
  async notify(input: NotifyInput): Promise<Notification> {
    const prefs = await this.getPreferences(input.userId);
    const channels = (Object.keys(prefs.channels) as NotificationChannel[]).filter(
      (ch) =>
        prefs.channels[ch] &&
        // With a digest enabled, emails are batched instead of sent one by one.
        !(ch === NotificationChannel.EMAIL && prefs.digest !== DigestFrequency.OFF),
    );
    const notification: Notification = { id: newId(), ...input, channels, createdAt: nowIso() };
    await this.notifications.save(notification);

    for (const sender of this.senders.filter((s) => channels.includes(s.channel))) {
      try {
        await sender.send(notification);
      } catch (err) {
        // One failing channel must not block the others.
        this.logger.error(`${sender.channel} delivery failed: ${(err as Error).message}`);
      }
    }
    return notification;
  }

  async list(userId: string, unreadOnly = false): Promise<Notification[]> {
    const items = await this.notifications.findMany(
      (n) => n.userId === userId && (!unreadOnly || !n.readAt),
    );
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async markRead(userId: string, id: string): Promise<Notification> {
    const notification = await this.notifications.findById(id);
    if (!notification || notification.userId !== userId) {
      throw new NotFoundException(`Notification ${id} not found`);
    }
    notification.readAt ??= nowIso();
    return this.notifications.save(notification);
  }

  async getPreferences(userId: string): Promise<NotificationPreferences> {
    const { id: _id, ...prefs } =
      (await this.preferences.findById(userId)) ?? defaultPreferences(userId);
    return prefs;
  }

  async updatePreferences(
    userId: string,
    dto: UpdateNotificationPreferencesDto,
  ): Promise<NotificationPreferences> {
    const current = (await this.preferences.findById(userId)) ?? defaultPreferences(userId);
    const updated: StoredPreferences = {
      ...current,
      channels: { ...current.channels, ...dto.channels },
      digest: dto.digest ?? current.digest,
    };
    await this.preferences.save(updated);
    return this.getPreferences(userId);
  }

  /** Users who chose a digest of the given frequency, with their unread items. */
  async collectDigests(
    frequency: DigestFrequency,
  ): Promise<Array<{ userId: string; items: Notification[] }>> {
    const subscribers = await this.preferences.findMany((p) => p.digest === frequency);
    return Promise.all(
      subscribers.map(async (p) => ({ userId: p.userId, items: await this.list(p.userId, true) })),
    );
  }
}
