/**
 * =============================================================================
 *  SERVICE NAMES AND DEFAULT ADDRESSES
 * =============================================================================
 * This file is plain TypeScript: there is nothing NestJS-specific in it.
 *
 * Every microservice has one stable name. That name is used in three places:
 *
 *  1. As the dependency-injection TOKEN of the `ClientProxy` that talks to the
 *     service. In NestJS a "token" is the key the DI container uses to find a
 *     provider. Classes are tokens automatically; for anything else (like a
 *     client for "castings-service") we use a string. See
 *     libs/common/src/clients/service-clients.module.ts.
 *  2. As the queue name when the transport is switched from TCP to RabbitMQ.
 *  3. To build env-var names for host/port overrides, for example
 *     CASTINGS_SERVICE_HOST and CASTINGS_SERVICE_PORT (see getServiceAddress).
 */
export enum ServiceName {
  // --- Core ---------------------------------------------------------------
  AUTH = 'auth-service',
  USERS = 'users-service',
  PROJECTS = 'projects-service',
  CASTINGS = 'castings-service',
  APPLICATIONS = 'applications-service',
  MESSAGING = 'messaging-service',
  BOOKMARKS = 'bookmarks-service',
  // --- Aggregate ----------------------------------------------------------
  AGGREGATION = 'aggregation-service',
  PARSER = 'parser-service',
  // --- Trust --------------------------------------------------------------
  VERIFICATION = 'verification-service',
  MODERATION = 'moderation-service',
  REVIEWS = 'reviews-service',
  // --- Match and notify ---------------------------------------------------
  SEARCH = 'search-service',
  RECOMMENDATION = 'recommendation-service',
  NOTIFICATION = 'notification-service',
  // --- Money and support --------------------------------------------------
  PAYMENTS = 'payments-service',
  ENTITLEMENTS = 'entitlements-service',
  MEDIA = 'media-service',
  ANALYTICS = 'analytics-service',
}

/** All service names as an array (handy for health checks and scripts). */
export const ALL_SERVICES: readonly ServiceName[] = Object.values(ServiceName);

/**
 * Default TCP ports used in local development. In Docker/Kubernetes every
 * service usually listens on the same port and is reached by host name instead;
 * override with <NAME>_SERVICE_HOST / <NAME>_SERVICE_PORT env vars.
 */
export const DEFAULT_SERVICE_PORTS: Readonly<Record<ServiceName, number>> = {
  [ServiceName.AUTH]: 4001,
  [ServiceName.USERS]: 4002,
  [ServiceName.PROJECTS]: 4003,
  [ServiceName.CASTINGS]: 4004,
  [ServiceName.APPLICATIONS]: 4005,
  [ServiceName.MESSAGING]: 4006,
  [ServiceName.BOOKMARKS]: 4007,
  [ServiceName.AGGREGATION]: 4008,
  [ServiceName.PARSER]: 4009,
  [ServiceName.VERIFICATION]: 4010,
  [ServiceName.MODERATION]: 4011,
  [ServiceName.REVIEWS]: 4012,
  [ServiceName.SEARCH]: 4013,
  [ServiceName.RECOMMENDATION]: 4014,
  [ServiceName.NOTIFICATION]: 4015,
  [ServiceName.PAYMENTS]: 4016,
  [ServiceName.ENTITLEMENTS]: 4017,
  [ServiceName.MEDIA]: 4018,
  [ServiceName.ANALYTICS]: 4019,
};

/** Ports of the HTTP-facing applications (the "edge" of the system). */
export const HTTP_PORTS = {
  /** Public REST API used by the web and mobile apps. */
  API_GATEWAY: 3000,
  /** Back-office REST API used by admins and moderators. */
  ADMIN_API: 3100,
  /** Socket.IO endpoint of messaging-service (chat + live notifications). */
  MESSAGING_REALTIME: 3200,
} as const;

/** "castings-service" -> "CASTINGS_SERVICE" (prefix for env-var overrides). */
export function serviceEnvPrefix(service: ServiceName): string {
  return service.toUpperCase().replace(/-/g, '_');
}

/** Reads one configuration value (process.env by default, or ConfigService). */
export type EnvLookup = (key: string) => string | undefined;

export const processEnvLookup: EnvLookup = (key) => process.env[key];

/** Where a service can be reached, honouring env-var overrides. */
export function getServiceAddress(
  service: ServiceName,
  env: EnvLookup = processEnvLookup,
): { host: string; port: number } {
  const prefix = serviceEnvPrefix(service);
  return {
    host: env(`${prefix}_HOST`) ?? '127.0.0.1',
    port: Number(env(`${prefix}_PORT`) ?? DEFAULT_SERVICE_PORTS[service]),
  };
}
