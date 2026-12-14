/**
 * Domain enums shared by every service. Plain TypeScript.
 *
 * TypeScript `enum`s are real JavaScript objects at runtime, which matters for
 * NestJS: class-validator's @IsEnum() and Swagger's @ApiProperty({ enum }) can
 * read their values. A `type Role = 'a' | 'b'` union would vanish at runtime.
 */

/** Roles from the pitch: who uses the platform. ADMIN is for the back office. */
export enum UserRole {
  ACTOR = 'actor',
  DIRECTOR = 'director',
  SCREENWRITER = 'screenwriter',
  CREW = 'crew',
  PRODUCER = 'producer',
  ADMIN = 'admin',
}

/** Roles a person may pick when signing up (everything except ADMIN). */
export const SELF_SERVICE_ROLES = Object.values(UserRole).filter((r) => r !== UserRole.ADMIN);

export enum CastingStatus {
  PENDING_REVIEW = 'pending_review',
  PUBLISHED = 'published',
  REJECTED = 'rejected',
  CLOSED = 'closed',
}

/** Where a casting came from: created in the app or aggregated from a channel. */
export enum CastingSource {
  NATIVE = 'native',
  AGGREGATED = 'aggregated',
}

export enum PayType {
  PAID = 'paid',
  UNPAID = 'unpaid',
  DEFERRED = 'deferred',
  NEGOTIABLE = 'negotiable',
}

export enum ApplicationStatus {
  SUBMITTED = 'submitted',
  SHORTLISTED = 'shortlisted',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  WITHDRAWN = 'withdrawn',
}

export enum ProjectStatus {
  PLANNING = 'planning',
  IN_PRODUCTION = 'in_production',
  COMPLETED = 'completed',
}

/** Kinds of content that can be bookmarked, reported or moderated. */
export enum ContentType {
  CASTING = 'casting',
  PROJECT = 'project',
  PROFILE = 'profile',
  REVIEW = 'review',
  MESSAGE = 'message',
}

export enum ModerationDecision {
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum ModerationItemStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum VerificationKind {
  IDENTITY = 'identity',
  LINKS = 'links',
}

export enum VerificationStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

export enum NotificationChannel {
  IN_APP = 'in_app',
  PUSH = 'push',
  EMAIL = 'email',
  TELEGRAM = 'telegram',
}

export enum DigestFrequency {
  OFF = 'off',
  DAILY = 'daily',
  WEEKLY = 'weekly',
}

/** Subscription tiers from the business model ($5 to $20 a month). */
export enum PlanTier {
  FREE = 'free',
  PRO = 'pro',
  STUDIO = 'studio',
}

export enum PaymentKind {
  SUBSCRIPTION = 'subscription',
  BOOST = 'boost',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
}

export enum BoostTarget {
  CASTING = 'casting',
  PROJECT = 'project',
  PROFILE = 'profile',
}

export enum MediaKind {
  PHOTO = 'photo',
  VIDEO = 'video',
  SHOWREEL = 'showreel',
  DOCUMENT = 'document',
}

export enum MediaStatus {
  AWAITING_UPLOAD = 'awaiting_upload',
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
}

export enum SearchDocumentType {
  CASTING = 'casting',
  PROFILE = 'profile',
  PROJECT = 'project',
}

export enum AggregationSourceKind {
  TELEGRAM = 'telegram',
  FACEBOOK = 'facebook',
  INSTAGRAM = 'instagram',
  PARTNER_FEED = 'partner_feed',
}
