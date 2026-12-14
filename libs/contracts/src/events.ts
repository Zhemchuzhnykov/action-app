/**
 * =============================================================================
 *  DOMAIN EVENTS (asynchronous, fire-and-forget communication)
 * =============================================================================
 * Services talk to each other in two ways:
 *
 *  1. REQUEST-RESPONSE ("message patterns", see patterns.ts)
 *     The caller needs an answer: "give me casting 42". In NestJS the caller
 *     uses `client.send(pattern, data)` and the receiver has a method decorated
 *     with `@MessagePattern(pattern)` whose return value is sent back.
 *
 *  2. EVENTS (this file)
 *     A service announces that something HAPPENED: "casting 42 was published".
 *     It does not wait for, or even know about, the receivers. In NestJS the
 *     publisher uses `client.emit(pattern, data)` and every interested service
 *     has a method decorated with `@EventPattern(pattern)`. Nothing is returned.
 *
 * Events are what keep a microservice system loosely coupled. The main data
 * flow of the platform is a chain of events:
 *
 *   aggregation.post.ingested -> parser.casting.extracted -> castings.casting.submitted
 *   -> moderation.decision.made -> castings.casting.published
 *   -> (search indexes it, recommendation matches it, bookmarks checks saved searches)
 *   -> recommendation.matches.found -> notification.in_app.created -> WebSocket push
 *
 * Naming convention: "<owning service>.<entity>.<past-tense verb>".
 */
import type {
  ApplicationStatus,
  BoostTarget,
  ContentType,
  MediaKind,
  ModerationDecision,
  PlanTier,
  UserRole,
  VerificationStatus,
} from './enums';
import type {
  Casting,
  ChatMessage,
  JobApplication,
  MediaAsset,
  Notification,
  ParsedCastingCard,
  Project,
  RawPost,
  Review,
  UserProfile,
} from './models';
import type { ServiceName } from './services';

export const Events = {
  USER_REGISTERED: 'auth.user.registered',
  USER_LOGGED_IN: 'auth.user.logged_in',
  USER_BLOCKED: 'moderation.user.blocked',
  PROFILE_UPDATED: 'users.profile.updated',
  PROJECT_CREATED: 'projects.project.created',
  PROJECT_POSITION_OPENED: 'projects.position.opened',
  CASTING_SUBMITTED: 'castings.casting.submitted',
  CASTING_PUBLISHED: 'castings.casting.published',
  CASTING_CLOSED: 'castings.casting.closed',
  APPLICATION_SUBMITTED: 'applications.application.submitted',
  APPLICATION_STATUS_CHANGED: 'applications.application.status_changed',
  MESSAGE_SENT: 'messaging.message.sent',
  POST_INGESTED: 'aggregation.post.ingested',
  CASTING_EXTRACTED: 'parser.casting.extracted',
  MODERATION_DECISION_MADE: 'moderation.decision.made',
  VERIFICATION_STATUS_CHANGED: 'verification.status.changed',
  REVIEW_CREATED: 'reviews.review.created',
  MATCHES_FOUND: 'recommendation.matches.found',
  SAVED_SEARCH_MATCHED: 'bookmarks.saved_search.matched',
  IN_APP_NOTIFICATION_CREATED: 'notification.in_app.created',
  SUBSCRIPTION_ACTIVATED: 'payments.subscription.activated',
  BOOST_PURCHASED: 'payments.boost.purchased',
  BOOST_ACTIVATED: 'entitlements.boost.activated',
  BOOST_EXPIRED: 'entitlements.boost.expired',
  MEDIA_PROCESSED: 'media.asset.processed',
} as const;

/** Union of every event name, e.g. 'castings.casting.published'. */
export type DomainEventName = (typeof Events)[keyof typeof Events];

/** The payload type of every event. The compiler checks publishers AND subscribers. */
export interface DomainEventPayloads {
  [Events.USER_REGISTERED]: { userId: string; email: string; role: UserRole; displayName: string };
  [Events.USER_LOGGED_IN]: { userId: string };
  [Events.USER_BLOCKED]: { userId: string; reason: string; blockedBy: string };
  [Events.PROFILE_UPDATED]: { profile: UserProfile };
  [Events.PROJECT_CREATED]: { project: Project };
  [Events.PROJECT_POSITION_OPENED]: { project: Project; positionId: string };
  [Events.CASTING_SUBMITTED]: { casting: Casting };
  [Events.CASTING_PUBLISHED]: { casting: Casting };
  [Events.CASTING_CLOSED]: { castingId: string };
  [Events.APPLICATION_SUBMITTED]: { application: JobApplication };
  [Events.APPLICATION_STATUS_CHANGED]: {
    application: JobApplication;
    previousStatus: ApplicationStatus;
  };
  [Events.MESSAGE_SENT]: { message: ChatMessage; recipientIds: string[] };
  [Events.POST_INGESTED]: { post: RawPost };
  [Events.CASTING_EXTRACTED]: { card: ParsedCastingCard; post: RawPost };
  [Events.MODERATION_DECISION_MADE]: {
    contentType: ContentType;
    contentId: string;
    decision: ModerationDecision;
    automatic: boolean;
    reason?: string;
  };
  [Events.VERIFICATION_STATUS_CHANGED]: { userId: string; status: VerificationStatus };
  [Events.REVIEW_CREATED]: { review: Review };
  [Events.MATCHES_FOUND]: { castingId: string; castingTitle: string; userIds: string[] };
  [Events.SAVED_SEARCH_MATCHED]: {
    userId: string;
    savedSearchId: string;
    savedSearchName: string;
    castingId: string;
    castingTitle: string;
  };
  [Events.IN_APP_NOTIFICATION_CREATED]: { notification: Notification };
  [Events.SUBSCRIPTION_ACTIVATED]: { userId: string; plan: PlanTier; periodEnd: string };
  [Events.BOOST_PURCHASED]: {
    userId: string;
    targetType: BoostTarget;
    targetId: string;
    durationDays: number;
  };
  [Events.BOOST_ACTIVATED]: {
    boostId: string;
    targetType: BoostTarget;
    targetId: string;
    expiresAt: string;
  };
  [Events.BOOST_EXPIRED]: { boostId: string; targetType: BoostTarget; targetId: string };
  [Events.MEDIA_PROCESSED]: { asset: MediaAsset; kind: MediaKind };
}

/**
 * The envelope every event travels in. Metadata such as `id` (for idempotency:
 * a subscriber can ignore an event it already processed) and `source` is
 * standard practice in event-driven systems.
 */
export interface DomainEvent<N extends DomainEventName = DomainEventName> {
  id: string;
  name: N;
  source: ServiceName;
  occurredAt: string;
  payload: DomainEventPayloads[N];
}

// Compile-time guard: fails to compile if an event name has no payload type.
type EnsureEveryEventHasAPayload = DomainEventPayloads[DomainEventName];
export type { EnsureEveryEventHasAPayload };
