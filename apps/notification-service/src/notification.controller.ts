/**
 * Most of this service is driven by EVENTS from other services: it turns
 * "something happened" into "tell this person about it".
 */
import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  Events,
  NotificationPatterns,
  VerificationStatus,
  type DomainEvent,
  type Notification,
  type NotificationPreferences,
  type UpdateNotificationPreferencesDto,
} from '@app/contracts';
import { NotificationService } from './notification.service';

@Controller()
export class NotificationController {
  constructor(private readonly notifications: NotificationService) {}

  // ----------------------------------------------------------------- requests
  @MessagePattern(NotificationPatterns.LIST)
  list(@Payload() p: { userId: string; unreadOnly?: boolean }): Promise<Notification[]> {
    return this.notifications.list(p.userId, p.unreadOnly);
  }

  @MessagePattern(NotificationPatterns.MARK_READ)
  markRead(@Payload() p: { userId: string; id: string }): Promise<Notification> {
    return this.notifications.markRead(p.userId, p.id);
  }

  @MessagePattern(NotificationPatterns.GET_PREFERENCES)
  getPreferences(@Payload('userId') userId: string): Promise<NotificationPreferences> {
    return this.notifications.getPreferences(userId);
  }

  @MessagePattern(NotificationPatterns.UPDATE_PREFERENCES)
  updatePreferences(
    @Payload() p: { userId: string; data: UpdateNotificationPreferencesDto },
  ): Promise<NotificationPreferences> {
    return this.notifications.updatePreferences(p.userId, p.data);
  }

  // ------------------------------------------------------------------- events
  @EventPattern(Events.USER_REGISTERED)
  async onUserRegistered(@Payload() e: DomainEvent<typeof Events.USER_REGISTERED>) {
    await this.notifications.notify({
      userId: e.payload.userId,
      type: 'welcome',
      title: `Welcome to Action!, ${e.payload.displayName}`,
      body: 'Complete your profile to get better casting recommendations.',
    });
  }

  @EventPattern(Events.APPLICATION_SUBMITTED)
  async onApplicationSubmitted(@Payload() e: DomainEvent<typeof Events.APPLICATION_SUBMITTED>) {
    const { application } = e.payload;
    if (!application.castingOwnerId) return;
    await this.notifications.notify({
      userId: application.castingOwnerId,
      type: 'application.submitted',
      title: `New application for "${application.castingTitle}"`,
      body: 'Open the casting to review it.',
      data: { applicationId: application.id, castingId: application.castingId },
    });
  }

  @EventPattern(Events.APPLICATION_STATUS_CHANGED)
  async onApplicationStatusChanged(
    @Payload() e: DomainEvent<typeof Events.APPLICATION_STATUS_CHANGED>,
  ) {
    const { application } = e.payload;
    await this.notifications.notify({
      userId: application.applicantId,
      type: 'application.status_changed',
      title: `Your application for "${application.castingTitle}" is now ${application.status}`,
      body: 'Open your applications for details.',
      data: { applicationId: application.id },
    });
  }

  @EventPattern(Events.MESSAGE_SENT)
  async onMessageSent(@Payload() e: DomainEvent<typeof Events.MESSAGE_SENT>) {
    for (const userId of e.payload.recipientIds) {
      await this.notifications.notify({
        userId,
        type: 'message.new',
        title: 'New message',
        body: e.payload.message.body.slice(0, 100),
        data: { conversationId: e.payload.message.conversationId },
      });
    }
  }

  @EventPattern(Events.VERIFICATION_STATUS_CHANGED)
  async onVerificationChanged(
    @Payload() e: DomainEvent<typeof Events.VERIFICATION_STATUS_CHANGED>,
  ) {
    const verified = e.payload.status === VerificationStatus.VERIFIED;
    await this.notifications.notify({
      userId: e.payload.userId,
      type: 'verification',
      title: verified ? 'You are verified!' : 'Verification was not approved',
      body: verified
        ? 'Your profile now shows the verified badge.'
        : 'Check the details and try again.',
    });
  }

  @EventPattern(Events.REVIEW_CREATED)
  async onReviewCreated(@Payload() e: DomainEvent<typeof Events.REVIEW_CREATED>) {
    await this.notifications.notify({
      userId: e.payload.review.subjectId,
      type: 'review.created',
      title: `You received a ${e.payload.review.rating}-star review`,
      body: e.payload.review.comment ?? '',
    });
  }

  @EventPattern(Events.MATCHES_FOUND)
  async onMatchesFound(@Payload() e: DomainEvent<typeof Events.MATCHES_FOUND>) {
    for (const userId of e.payload.userIds) {
      await this.notifications.notify({
        userId,
        type: 'casting.recommended',
        title: `New casting for you: ${e.payload.castingTitle}`,
        body: 'It matches your profile.',
        data: { castingId: e.payload.castingId },
      });
    }
  }

  @EventPattern(Events.SAVED_SEARCH_MATCHED)
  async onSavedSearchMatched(@Payload() e: DomainEvent<typeof Events.SAVED_SEARCH_MATCHED>) {
    await this.notifications.notify({
      userId: e.payload.userId,
      type: 'saved_search.matched',
      title: `New match for "${e.payload.savedSearchName}"`,
      body: e.payload.castingTitle,
      data: { castingId: e.payload.castingId },
    });
  }
}
