/**
 * auth-service: sign-up, login, OAuth (stub), JWT issuing, roles.
 *
 * Owns the CREDENTIALS of users (email, password hash, role, blocked flag).
 * Profile data (name, bio, photos) lives in users-service: each service owns
 * its own data, and they stay in sync through events (auth.user.registered).
 */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, JwtSharedModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { AdminSeeder } from './admin.seeder';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import {
  CredentialsRepository,
  InMemoryCredentialsRepository,
  InMemoryRefreshTokenRepository,
  RefreshTokenRepository,
} from './credentials.repository';
import { PasswordHasher } from './password-hasher';
import { TokenService } from './token.service';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.AUTH }),
    HealthModule.register(ServiceName.AUTH),
    // Gives us JwtService, configured with the shared secret and token TTL.
    JwtSharedModule.register(),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    TokenService,
    PasswordHasher,
    AdminSeeder,
    { provide: CredentialsRepository, useClass: InMemoryCredentialsRepository },
    { provide: RefreshTokenRepository, useClass: InMemoryRefreshTokenRepository },
  ],
})
export class AuthModule {}
