import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import { EventBus, newId, nowIso } from '@app/common';
import {
  Events,
  type AuthTokens,
  type AuthUser,
  type LoginDto,
  type RegisterDto,
} from '@app/contracts';
import { CredentialsRepository, type UserCredentials } from './credentials.repository';
import { PasswordHasher } from './password-hasher';
import { TokenService } from './token.service';

/** OAuth providers we plan to support (see getOAuthUrl). */
export const OAUTH_PROVIDERS = ['google', 'apple', 'facebook'] as const;

const toAuthUser = (c: UserCredentials): AuthUser => ({ id: c.id, email: c.email, role: c.role });

@Injectable()
export class AuthService {
  constructor(
    private readonly credentials: CredentialsRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly events: EventBus,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokens> {
    const email = dto.email.toLowerCase();
    if (await this.credentials.findByEmail(email)) {
      throw new ConflictException('An account with this email already exists');
    }
    const user: UserCredentials = {
      id: newId(),
      email,
      passwordHash: await this.hasher.hash(dto.password),
      role: dto.role,
      displayName: dto.displayName,
      blocked: false,
      createdAt: nowIso(),
    };
    await this.credentials.save(user);

    // users-service creates the profile, notification-service sends a welcome
    // message, analytics-service counts the sign-up. auth-service does not
    // know or care who listens.
    await this.events.publish(Events.USER_REGISTERED, {
      userId: user.id,
      email: user.email,
      role: user.role,
      displayName: user.displayName,
    });
    return this.tokens.issue(toAuthUser(user));
  }

  async login(dto: LoginDto): Promise<AuthTokens> {
    const user = await this.credentials.findByEmail(dto.email);
    // Same message for "no such user" and "wrong password": do not reveal
    // which emails are registered.
    if (!user || !(await this.hasher.verify(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    this.assertNotBlocked(user);
    await this.events.publish(Events.USER_LOGGED_IN, { userId: user.id });
    return this.tokens.issue(toAuthUser(user));
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const userId = await this.tokens.consumeRefreshToken(refreshToken);
    const user = await this.credentials.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Account no longer exists');
    }
    this.assertNotBlocked(user);
    return this.tokens.issue(toAuthUser(user));
  }

  async me(userId: string): Promise<AuthUser> {
    const user = await this.credentials.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toAuthUser(user);
  }

  /** OAuth placeholder: the flow (redirect + callback) is connected later. */
  getOAuthUrl(provider: string): never {
    if (!(OAUTH_PROVIDERS as readonly string[]).includes(provider)) {
      throw new BadRequestException(
        `Unsupported OAuth provider. Use: ${OAUTH_PROVIDERS.join(', ')}`,
      );
    }
    throw new NotImplementedException(
      `OAuth with ${provider} is not connected yet. Add a provider strategy in auth-service.`,
    );
  }

  /** Called when moderation blocks a user: their logins stop working. */
  async block(userId: string): Promise<void> {
    const user = await this.credentials.findById(userId);
    if (user) {
      user.blocked = true;
      await this.credentials.save(user);
    }
  }

  private assertNotBlocked(user: UserCredentials): void {
    if (user.blocked) {
      throw new ForbiddenException('This account is blocked');
    }
  }
}
