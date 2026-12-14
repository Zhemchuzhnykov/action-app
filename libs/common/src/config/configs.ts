/**
 * =============================================================================
 *  NAMESPACED CONFIGURATION with registerAs()
 * =============================================================================
 * `registerAs('jwt', factory)` creates a "configuration namespace". When it is
 * passed to `ConfigModule.forRoot({ load: [jwtConfig] })`, NestJS registers a
 * provider for it, and any class can then inject a strongly typed object:
 *
 *   constructor(
 *     @Inject(jwtConfig.KEY) private readonly jwt: ConfigType<typeof jwtConfig>,
 *   ) {}
 *   ...this.jwt.secret   // typed as string, no magic strings
 *
 * `jwtConfig.KEY` is the injection token NestJS generated for this namespace.
 * `ConfigType<typeof jwtConfig>` is a helper type equal to the factory's return
 * type. Compare this with `configService.get<string>('JWT_SECRET')`, which
 * works too but is not type-checked.
 */
import { registerAs } from '@nestjs/config';

export const DEV_JWT_SECRET = 'dev-only-insecure-secret-change-me';

export const jwtConfig = registerAs('jwt', () => ({
  /**
   * HS256 shared secret. In production prefer RS256: auth-service keeps the
   * private key, and the gateways verify tokens with the public key.
   */
  secret: process.env.JWT_SECRET ?? DEV_JWT_SECRET,
  accessTokenTtlSeconds: Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 15 * 60),
  refreshTokenTtlSeconds: Number(process.env.JWT_REFRESH_TTL_SECONDS ?? 30 * 24 * 60 * 60),
}));

export const rpcConfig = registerAs('rpc', () => ({
  /** How long a caller waits for another service to answer. */
  timeoutMs: Number(process.env.RPC_TIMEOUT_MS ?? 5000),
}));
