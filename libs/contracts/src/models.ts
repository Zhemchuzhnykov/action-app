/**
 * Resource shapes that travel between services ("the wire format").
 *
 * These are TypeScript interfaces, so they exist only at compile time. That is
 * fine for data that is serialized to JSON between processes. Dates are ISO
 * strings because JSON has no Date type.
 *
 * In a real system each service may store its data differently (SQL tables,
 * documents...). These interfaces describe what a service RETURNS, not how it
 * stores it.
 */
import type {
  AggregationSourceKind,
  ApplicationStatus,
  BoostTarget,
  CastingSource,
  CastingStatus,
  ContentType,
  DigestFrequency,
  MediaKind,
  MediaStatus,
  ModerationItemStatus,
  NotificationChannel,
  PaymentKind,
  PaymentStatus,
  PayType,
  PlanTier,
  ProjectStatus,
  SearchDocumentType,
  UserRole,
  VerificationKind,
  VerificationStatus,
} from './enums';

// ---------------------------------------------------------------- auth ----
/** The identity the API gateway attaches to every authenticated request. */
export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

/** What is inside a signed JWT access token. `sub` (subject) = user id. */
export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Access-token lifetime in seconds. */
  expiresIn: number;
  user: AuthUser;
}

// ------------------------------------------------------------ profiles ----
export interface MediaLink {
  kind: MediaKind;
  url: string;
  title?: string;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  role: UserRole;
  bio?: string;
  location?: string;
  skills: string[];
  ageRange?: { min: number; max: number };
  mediaLinks: MediaLink[];
  verified: boolean;
  /** 0..100, computed by users-service. */
  completeness: number;
  updatedAt: string;
}

// ------------------------------------------------------------ projects ----
export interface ProjectMember {
  userId: string;
  /** Free-text title on this project, e.g. "Director of photography". */
  title: string;
  joinedAt: string;
}

export interface OpenPosition {
  id: string;
  title: string;
  role: UserRole;
  description?: string;
  isFilled: boolean;
}

export interface Project {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  status: ProjectStatus;
  location?: string;
  members: ProjectMember[];
  positions: OpenPosition[];
  createdAt: string;
}

// ------------------------------------------------------------ castings ----
export interface Casting {
  id: string;
  /** Empty for aggregated castings that nobody on the platform owns yet. */
  ownerId?: string;
  projectId?: string;
  title: string;
  description: string;
  roleType: UserRole;
  requirements: string[];
  location?: string;
  payType: PayType;
  payAmount?: number;
  deadline?: string;
  status: CastingStatus;
  source: CastingSource;
  sourceUrl?: string;
  createdAt: string;
  publishedAt?: string;
}

// -------------------------------------------------------- applications ----
export interface ApplicationHistoryEntry {
  status: ApplicationStatus;
  at: string;
  by: string;
}

export interface JobApplication {
  id: string;
  castingId: string;
  castingTitle: string;
  castingOwnerId?: string;
  applicantId: string;
  coverLetter?: string;
  status: ApplicationStatus;
  history: ApplicationHistoryEntry[];
  createdAt: string;
}

// ----------------------------------------------------------- messaging ----
export interface Conversation {
  id: string;
  participantIds: string[];
  createdAt: string;
  lastMessageAt?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  sentAt: string;
}

// ----------------------------------------------------------- bookmarks ----
export interface Bookmark {
  id: string;
  userId: string;
  targetType: ContentType;
  targetId: string;
  createdAt: string;
}

export interface SearchQuery {
  text?: string;
  type?: SearchDocumentType;
  role?: UserRole;
  location?: string;
  payType?: PayType;
  limit?: number;
}

export interface SavedSearch {
  id: string;
  userId: string;
  name: string;
  query: SearchQuery;
  notify: boolean;
  createdAt: string;
}

// --------------------------------------------------------- aggregation ----
export interface AggregationSource {
  id: string;
  kind: AggregationSourceKind;
  name: string;
  /** Channel handle, page id or feed URL. */
  handle: string;
  enabled: boolean;
  lastRunAt?: string;
}

/** A post exactly as a source connector fetched it, before parsing. */
export interface RawPost {
  id: string;
  sourceId: string;
  sourceKind: AggregationSourceKind;
  externalId: string;
  text: string;
  url?: string;
  postedAt: string;
}

/** The structured "casting card" the parser extracts from a RawPost. */
export interface ParsedCastingCard {
  title: string;
  description: string;
  roleType: UserRole;
  requirements: string[];
  location?: string;
  payType: PayType;
  payAmount?: number;
  deadline?: string;
  sourceUrl?: string;
  /** Hash used for de-duplication across sources. */
  fingerprint: string;
}

// ---------------------------------------------------------------- trust ----
export interface VerificationCheck {
  name: string;
  passed: boolean;
  details?: string;
}

export interface VerificationRequest {
  id: string;
  userId: string;
  kind: VerificationKind;
  links: string[];
  status: VerificationStatus;
  checks: VerificationCheck[];
  reviewedBy?: string;
  note?: string;
  createdAt: string;
}

export interface ModerationItem {
  id: string;
  contentType: ContentType;
  contentId: string;
  /** Short human-readable summary of what is being reviewed. */
  preview: string;
  reason: string;
  /** 0..1, how likely the automatic detector thinks this is scam/spam. */
  autoScore: number;
  flags: string[];
  status: ModerationItemStatus;
  decidedBy?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  targetType: ContentType;
  targetId: string;
  reason: string;
  createdAt: string;
}

export interface Review {
  id: string;
  authorId: string;
  subjectId: string;
  rating: number;
  comment?: string;
  projectId?: string;
  createdAt: string;
}

export interface RatingSummary {
  subjectId: string;
  average: number;
  count: number;
}

// -------------------------------------------------------------- search ----
export interface SearchDocument {
  id: string;
  type: SearchDocumentType;
  title: string;
  text: string;
  facets: {
    role?: UserRole;
    location?: string;
    payType?: PayType;
    verified?: boolean;
  };
  boosted: boolean;
  updatedAt: string;
}

export interface SearchResult {
  total: number;
  items: SearchDocument[];
  /** facet name -> facet value -> number of matching documents */
  facets: Record<string, Record<string, number>>;
}

// ------------------------------------------------------ recommendation ----
export interface FeedItem {
  castingId: string;
  title: string;
  score: number;
  boosted: boolean;
  reasons: string[];
}

// -------------------------------------------------------- notification ----
export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  channels: NotificationChannel[];
  data?: Record<string, unknown>;
  readAt?: string;
  createdAt: string;
}

export interface NotificationPreferences {
  userId: string;
  channels: Record<NotificationChannel, boolean>;
  digest: DigestFrequency;
}

// -------------------------------------------------------------- money -----
export interface CheckoutSession {
  id: string;
  userId: string;
  kind: PaymentKind;
  plan?: PlanTier;
  boostTargetType?: BoostTarget;
  boostTargetId?: string;
  amountCents: number;
  currency: string;
  status: PaymentStatus;
  /** Where the client should redirect the user to pay (fake in development). */
  checkoutUrl: string;
  createdAt: string;
}

export interface Boost {
  id: string;
  userId: string;
  targetType: BoostTarget;
  targetId: string;
  startsAt: string;
  expiresAt: string;
}

export interface Entitlements {
  userId: string;
  plan: PlanTier;
  planExpiresAt?: string;
  features: string[];
  activeBoosts: Boost[];
}

// --------------------------------------------------------------- media ----
export interface MediaAsset {
  id: string;
  ownerId: string;
  kind: MediaKind;
  status: MediaStatus;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  /** Pre-signed URL the client PUTs the file to (only while awaiting upload). */
  uploadUrl?: string;
  url?: string;
  thumbnails: string[];
  createdAt: string;
}

// ----------------------------------------------------------- analytics ----
export interface AnalyticsSummary {
  totals: Record<string, number>;
  activeUsersLast30Days: number;
  /** Progress towards the 2026 targets from the pitch deck. */
  targets2026: Array<{ metric: string; target: number; current: number; progressPercent: number }>;
}

// ------------------------------------------------------------- shared -----
export interface ServiceHealth {
  service: string;
  status: 'ok' | 'down';
  uptimeSeconds?: number;
  timestamp: string;
  error?: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}
