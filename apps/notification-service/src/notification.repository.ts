import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { Notification, NotificationPreferences } from '@app/contracts';

export abstract class NotificationsRepository extends Repository<Notification> {}
@Injectable()
export class InMemoryNotificationsRepository
  extends InMemoryRepository<Notification>
  implements NotificationsRepository {}

export type StoredPreferences = NotificationPreferences & { id: string };
export abstract class PreferencesRepository extends Repository<StoredPreferences> {}
@Injectable()
export class InMemoryPreferencesRepository
  extends InMemoryRepository<StoredPreferences>
  implements PreferencesRepository {}
