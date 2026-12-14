/**
 * =============================================================================
 *  MESSAGE PATTERNS (synchronous request-response between services)
 * =============================================================================
 * A "pattern" is the address of a handler inside a microservice. In NestJS:
 *
 *   // caller (for example the API gateway)
 *   this.castingsClient.send(CastingsPatterns.GET, { id })   // returns an Observable
 *
 *   // receiver (castings-service)
 *   @MessagePattern(CastingsPatterns.GET)
 *   get(@Payload() { id }: { id: string }) { ... }        // return value = response
 *
 * Patterns can be strings or objects ({ cmd: 'get' }). Strings in a shared
 * constants file give one source of truth and protect against typos: a pattern
 * that matches no handler fails at runtime with "There is no matching message
 * handler defined in the remote service".
 *
 * Convention: "<service>.<resource>.<action>".
 */

/** Implemented by EVERY service (see libs/common/src/health). */
export const SharedPatterns = {
  HEALTH: 'health.check',
} as const;

export const AuthPatterns = {
  REGISTER: 'auth.register',
  LOGIN: 'auth.login',
  REFRESH: 'auth.refresh',
  ME: 'auth.me',
  OAUTH_URL: 'auth.oauth.url',
} as const;

export const UsersPatterns = {
  GET_PROFILE: 'users.profile.get',
  UPDATE_PROFILE: 'users.profile.update',
} as const;

export const ProjectsPatterns = {
  CREATE: 'projects.create',
  LIST: 'projects.list',
  GET: 'projects.get',
  ADD_MEMBER: 'projects.members.add',
  OPEN_POSITION: 'projects.positions.open',
} as const;

export const CastingsPatterns = {
  CREATE: 'castings.create',
  LIST: 'castings.list',
  GET: 'castings.get',
  CLOSE: 'castings.close',
} as const;

export const ApplicationsPatterns = {
  APPLY: 'applications.apply',
  LIST_FOR_CASTING: 'applications.list_for_casting',
  LIST_MINE: 'applications.list_mine',
  CHANGE_STATUS: 'applications.change_status',
} as const;

export const MessagingPatterns = {
  START_CONVERSATION: 'messaging.conversations.start',
  LIST_CONVERSATIONS: 'messaging.conversations.list',
  LIST_MESSAGES: 'messaging.messages.list',
  SEND_MESSAGE: 'messaging.messages.send',
} as const;

export const BookmarksPatterns = {
  ADD: 'bookmarks.add',
  LIST: 'bookmarks.list',
  REMOVE: 'bookmarks.remove',
  SAVE_SEARCH: 'bookmarks.searches.save',
  LIST_SEARCHES: 'bookmarks.searches.list',
} as const;

export const AggregationPatterns = {
  LIST_SOURCES: 'aggregation.sources.list',
  RUN_NOW: 'aggregation.run_now',
} as const;

export const ParserPatterns = {
  PARSE_TEXT: 'parser.parse_text',
} as const;

export const VerificationPatterns = {
  SUBMIT: 'verification.submit',
  GET_MINE: 'verification.get_mine',
  LIST: 'verification.list',
  DECIDE: 'verification.decide',
} as const;

export const ModerationPatterns = {
  QUEUE: 'moderation.queue.list',
  DECIDE: 'moderation.queue.decide',
  REPORT: 'moderation.reports.create',
  LIST_REPORTS: 'moderation.reports.list',
  BLOCK_USER: 'moderation.users.block',
} as const;

export const ReviewsPatterns = {
  CREATE: 'reviews.create',
  LIST_FOR_USER: 'reviews.list_for_user',
  SUMMARY: 'reviews.summary',
} as const;

export const SearchPatterns = {
  QUERY: 'search.query',
} as const;

export const RecommendationPatterns = {
  FEED: 'recommendation.feed',
} as const;

export const NotificationPatterns = {
  LIST: 'notification.list',
  MARK_READ: 'notification.mark_read',
  GET_PREFERENCES: 'notification.preferences.get',
  UPDATE_PREFERENCES: 'notification.preferences.update',
} as const;

export const PaymentsPatterns = {
  CREATE_CHECKOUT: 'payments.checkout.create',
  HANDLE_WEBHOOK: 'payments.webhook.handle',
  LIST_MINE: 'payments.list_mine',
} as const;

export const EntitlementsPatterns = {
  GET: 'entitlements.get',
  CHECK_FEATURE: 'entitlements.check_feature',
} as const;

export const MediaPatterns = {
  REQUEST_UPLOAD: 'media.upload.request',
  COMPLETE_UPLOAD: 'media.upload.complete',
  GET: 'media.get',
} as const;

export const AnalyticsPatterns = {
  TRACK: 'analytics.track',
  SUMMARY: 'analytics.summary',
} as const;
