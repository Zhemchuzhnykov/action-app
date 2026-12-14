/**
 * =============================================================================
 *  WHO LISTENS TO WHICH EVENT (development "routing table")
 * =============================================================================
 * With a real message broker (RabbitMQ, Kafka, NATS...) a publisher sends an
 * event ONCE to the broker, and the broker fans it out to every service that
 * subscribed. Publishers never need to know their subscribers.
 *
 * This boilerplate must run without any infrastructure, so by default services
 * talk over plain TCP (NestJS's built-in `Transport.TCP`). TCP is point to point,
 * so the publisher must deliver the event to each subscriber itself. This table
 * tells the EventBus (libs/common/src/events/event-bus.ts) where to send each
 * event.
 *
 * When you plug in a broker you swap the EventBus implementation, and each
 * service then declares its own interest with @EventPattern handlers bound to an
 * exchange or topic. This table can then be deleted.
 *
 * Keep it in sync with the @EventPattern(...) handlers in each service.
 */
import { Events, type DomainEventName } from './events';
import { ServiceName } from './services';

export const EVENT_SUBSCRIPTIONS = {
  [Events.USER_REGISTERED]: [ServiceName.USERS, ServiceName.NOTIFICATION, ServiceName.ANALYTICS],
  [Events.USER_LOGGED_IN]: [ServiceName.ANALYTICS],
  [Events.USER_BLOCKED]: [ServiceName.AUTH, ServiceName.MESSAGING],
  [Events.PROFILE_UPDATED]: [ServiceName.SEARCH, ServiceName.RECOMMENDATION],
  [Events.PROJECT_CREATED]: [ServiceName.SEARCH, ServiceName.ANALYTICS],
  [Events.PROJECT_POSITION_OPENED]: [ServiceName.SEARCH],
  [Events.CASTING_SUBMITTED]: [ServiceName.MODERATION],
  [Events.CASTING_PUBLISHED]: [
    ServiceName.SEARCH,
    ServiceName.RECOMMENDATION,
    ServiceName.BOOKMARKS,
    ServiceName.ANALYTICS,
  ],
  [Events.CASTING_CLOSED]: [ServiceName.SEARCH, ServiceName.RECOMMENDATION],
  [Events.APPLICATION_SUBMITTED]: [ServiceName.NOTIFICATION, ServiceName.ANALYTICS],
  [Events.APPLICATION_STATUS_CHANGED]: [ServiceName.NOTIFICATION],
  [Events.MESSAGE_SENT]: [ServiceName.NOTIFICATION],
  [Events.POST_INGESTED]: [ServiceName.PARSER],
  [Events.CASTING_EXTRACTED]: [ServiceName.CASTINGS],
  [Events.MODERATION_DECISION_MADE]: [ServiceName.CASTINGS],
  [Events.VERIFICATION_STATUS_CHANGED]: [ServiceName.USERS, ServiceName.NOTIFICATION],
  [Events.REVIEW_CREATED]: [ServiceName.NOTIFICATION, ServiceName.ANALYTICS],
  [Events.MATCHES_FOUND]: [ServiceName.NOTIFICATION],
  [Events.SAVED_SEARCH_MATCHED]: [ServiceName.NOTIFICATION],
  [Events.IN_APP_NOTIFICATION_CREATED]: [ServiceName.MESSAGING],
  [Events.SUBSCRIPTION_ACTIVATED]: [ServiceName.ENTITLEMENTS, ServiceName.ANALYTICS],
  [Events.BOOST_PURCHASED]: [ServiceName.ENTITLEMENTS, ServiceName.ANALYTICS],
  [Events.BOOST_ACTIVATED]: [ServiceName.SEARCH, ServiceName.RECOMMENDATION],
  [Events.BOOST_EXPIRED]: [ServiceName.SEARCH, ServiceName.RECOMMENDATION],
  [Events.MEDIA_PROCESSED]: [ServiceName.USERS],
} satisfies Record<DomainEventName, readonly ServiceName[]>;
