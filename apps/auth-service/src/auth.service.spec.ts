/**
 * =============================================================================
 *  Example UNIT TEST of a NestJS provider
 * =============================================================================
 * Test.createTestingModule() (from @nestjs/testing) builds a small, isolated
 * DI container, just like @Module() does, but only with what the test needs.
 * `.compile()` resolves all dependencies; `module.get(AuthService)` returns
 * the instance Nest created, with its constructor dependencies injected.
 *
 * The power of DI shows here: AuthService asks for an EventBus and a
 * TokenService, and the test decides what they are:
 *   - real classes where they are cheap (in-memory repository, hasher),
 *   - FAKES with `useValue` where they would reach the outside world
 *     (EventBus would send TCP messages) or need configuration (TokenService
 *     needs JwtService and the JWT config).
 * AuthService itself is not changed in any way to make it testable.
 *
 * Run with `npm test` (all tests) or `npm test -- auth.service`.
 */
import { jest } from '@jest/globals';
import {
  ConflictException,
  ForbiddenException,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EventBus } from '@app/common';
import { Events, UserRole, type AuthTokens, type AuthUser } from '@app/contracts';
import { AuthService } from './auth.service';
import { CredentialsRepository, InMemoryCredentialsRepository } from './credentials.repository';
import { PasswordHasher } from './password-hasher';
import { TokenService } from './token.service';

describe('AuthService', () => {
  let auth: AuthService;
  let credentials: CredentialsRepository;
  // jest.fn() records every call, so we can assert which events were published.
  const publish = jest.fn(async (..._args: unknown[]) => undefined);
  const fakeTokens = {
    issue: async (user: AuthUser): Promise<AuthTokens> => ({
      accessToken: `access-for-${user.id}`,
      refreshToken: 'refresh',
      expiresIn: 900,
      user,
    }),
  };

  // beforeEach: a fresh container per test, so tests cannot affect each other.
  beforeEach(async () => {
    publish.mockClear();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        PasswordHasher,
        { provide: CredentialsRepository, useClass: InMemoryCredentialsRepository },
        // `useValue` replaces the real provider with any object we like.
        { provide: TokenService, useValue: fakeTokens },
        { provide: EventBus, useValue: { publish } },
      ],
    }).compile();

    auth = moduleRef.get(AuthService);
    credentials = moduleRef.get(CredentialsRepository);
  });

  const registration = {
    email: 'Anna@Example.com',
    password: 'super-secret-1',
    displayName: 'Anna',
    role: UserRole.ACTOR,
  };

  it('registers a user, stores a hashed password and publishes USER_REGISTERED', async () => {
    const tokens = await auth.register(registration);

    const stored = await credentials.findByEmail('anna@example.com');
    expect(stored).toBeDefined();
    expect(stored!.passwordHash).not.toContain(registration.password);
    expect(tokens.accessToken).toBe(`access-for-${stored!.id}`);
    expect(publish).toHaveBeenCalledWith(
      Events.USER_REGISTERED,
      expect.objectContaining({ userId: stored!.id, role: UserRole.ACTOR }),
    );
  });

  it('rejects a second account with the same email (any letter case)', async () => {
    await auth.register(registration);
    await expect(
      auth.register({ ...registration, email: 'anna@example.com' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('logs in with the right password and refuses a wrong one', async () => {
    await auth.register(registration);

    await expect(
      auth.login({ email: 'anna@example.com', password: 'super-secret-1' }),
    ).resolves.toHaveProperty('accessToken');
    await expect(
      auth.login({ email: 'anna@example.com', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses to log in a blocked user', async () => {
    await auth.register(registration);
    const stored = await credentials.findByEmail('anna@example.com');
    await auth.block(stored!.id);

    await expect(
      auth.login({ email: 'anna@example.com', password: 'super-secret-1' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('reports OAuth providers as not connected yet', () => {
    expect(() => auth.getOAuthUrl('google')).toThrow(NotImplementedException);
  });
});
