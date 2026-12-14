import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  AuthPatterns,
  Events,
  type AuthTokens,
  type AuthUser,
  type DomainEvent,
  type LoginDto,
  type RegisterDto,
} from '@app/contracts';
import { AuthService } from './auth.service';

/** Thin transport layer: see castings-service for detailed comments. */
@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern(AuthPatterns.REGISTER)
  register(@Payload() dto: RegisterDto): Promise<AuthTokens> {
    return this.authService.register(dto);
  }

  @MessagePattern(AuthPatterns.LOGIN)
  login(@Payload() dto: LoginDto): Promise<AuthTokens> {
    return this.authService.login(dto);
  }

  // @Payload('refreshToken') extracts one property of the payload.
  @MessagePattern(AuthPatterns.REFRESH)
  refresh(@Payload('refreshToken') refreshToken: string): Promise<AuthTokens> {
    return this.authService.refresh(refreshToken);
  }

  @MessagePattern(AuthPatterns.ME)
  me(@Payload('userId') userId: string): Promise<AuthUser> {
    return this.authService.me(userId);
  }

  @MessagePattern(AuthPatterns.OAUTH_URL)
  oauthUrl(@Payload('provider') provider: string): never {
    return this.authService.getOAuthUrl(provider);
  }

  @EventPattern(Events.USER_BLOCKED)
  async onUserBlocked(@Payload() event: DomainEvent<typeof Events.USER_BLOCKED>): Promise<void> {
    await this.authService.block(event.payload.userId);
  }
}
