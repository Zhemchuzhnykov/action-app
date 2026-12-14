/**
 * Issues access tokens (short-lived JWTs) and refresh tokens (long-lived,
 * random, single-use: "rotation").
 *
 * Shows injecting a typed CONFIG NAMESPACE: @Inject(jwtConfig.KEY) gives the
 * object returned by the registerAs('jwt', ...) factory in
 * libs/common/src/config/configs.ts.
 */
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { jwtConfig } from '@app/common';
import type { AuthTokens, AuthUser, JwtPayload } from '@app/contracts';
import { RefreshTokenRepository } from './credentials.repository';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    @Inject(jwtConfig.KEY) private readonly jwtSettings: ConfigType<typeof jwtConfig>,
    private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  async issue(user: AuthUser): Promise<AuthTokens> {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);

    const refreshToken = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.jwtSettings.refreshTokenTtlSeconds * 1000);
    await this.refreshTokens.save({
      id: sha256(refreshToken),
      userId: user.id,
      expiresAt: expiresAt.toISOString(),
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: this.jwtSettings.accessTokenTtlSeconds,
      user,
    };
  }

  /** Consumes a refresh token and returns its user id (each token works once). */
  async consumeRefreshToken(refreshToken: string): Promise<string> {
    const record = await this.refreshTokens.findById(sha256(refreshToken));
    if (!record) {
      throw new UnauthorizedException('Unknown refresh token');
    }
    await this.refreshTokens.delete(record.id);
    if (new Date(record.expiresAt).getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token expired');
    }
    return record.userId;
  }
}
