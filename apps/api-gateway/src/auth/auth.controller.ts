/**
 * =============================================================================
 *  HTTP CONTROLLER: maps URLs to methods
 * =============================================================================
 *  @Controller('auth')       all routes start with /api/v1/auth
 *  @Post('login')            POST /api/v1/auth/login
 *  @Body() dto: LoginDto     the JSON body, validated by the global ValidationPipe
 *  @Param('provider')        a URL segment (:provider)
 *  @HttpCode(200)            POST answers 201 Created by default; login creates nothing
 *  @Public()                 our decorator: skip JwtAuthGuard (no token needed)
 *  @Throttle({...})          stricter rate limit for this route (brute-force protection)
 *  @ApiTags/@ApiOperation    Swagger documentation only
 *
 * Returning a Promise is fine: NestJS awaits it and serializes the result to JSON.
 * The controller does no business logic: it forwards to auth-service.
 */
import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, InjectServiceClient, Public, ServiceClient } from '@app/common';
import {
  AuthPatterns,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  ServiceName,
  type AuthTokens,
  type AuthUser,
} from '@app/contracts';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(@InjectServiceClient(ServiceName.AUTH) private readonly auth: ServiceClient) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Create an account and receive tokens' })
  register(@Body() dto: RegisterDto): Promise<AuthTokens> {
    return this.auth.send(AuthPatterns.REGISTER, dto);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post('login')
  @ApiOperation({ summary: 'Log in with email and password' })
  login(@Body() dto: LoginDto): Promise<AuthTokens> {
    return this.auth.send(AuthPatterns.LOGIN, dto);
  }

  @Public()
  @HttpCode(200)
  @Post('refresh')
  @ApiOperation({ summary: 'Exchange a refresh token for a new token pair' })
  refresh(@Body() dto: RefreshTokenDto): Promise<AuthTokens> {
    return this.auth.send(AuthPatterns.REFRESH, dto);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Who am I?' })
  me(@CurrentUser() user: AuthUser): Promise<AuthUser> {
    return this.auth.send(AuthPatterns.ME, { userId: user.id });
  }

  @Public()
  @Get('oauth/:provider')
  @ApiOperation({ summary: 'Start an OAuth login (not connected yet: returns 501)' })
  oauth(@Param('provider') provider: string): Promise<{ url: string }> {
    return this.auth.send(AuthPatterns.OAUTH_URL, { provider });
  }
}
