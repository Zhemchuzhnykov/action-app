/**
 * LIFECYCLE HOOKS: NestJS calls special methods at key moments of the app's life:
 *
 *   onModuleInit()            after this module's providers are created
 *   onApplicationBootstrap()  after ALL modules are initialised (used here)
 *   onModuleDestroy()         when shutdown starts
 *   beforeApplicationShutdown() / onApplicationShutdown()  during shutdown
 *
 * You opt in by implementing the matching interface (OnApplicationBootstrap...).
 *
 * This seeder creates a development admin account so the admin API can be
 * tried immediately. It never runs in production.
 */
import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { newId, nowIso } from '@app/common';
import { UserRole } from '@app/contracts';
import { CredentialsRepository } from './credentials.repository';
import { PasswordHasher } from './password-hasher';

@Injectable()
export class AdminSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminSeeder.name);

  constructor(
    private readonly config: ConfigService,
    private readonly credentials: CredentialsRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.config.get<string>('NODE_ENV') === 'production') {
      return;
    }
    // ConfigService.get(key, defaultValue) reads env vars (and .env).
    const email = this.config.get<string>('DEV_ADMIN_EMAIL', 'admin@action.local').toLowerCase();
    const password = this.config.get<string>('DEV_ADMIN_PASSWORD', 'admin-password');
    if (await this.credentials.findByEmail(email)) {
      return;
    }
    await this.credentials.save({
      id: newId(),
      email,
      passwordHash: await this.hasher.hash(password),
      role: UserRole.ADMIN,
      displayName: 'Platform admin',
      blocked: false,
      createdAt: nowIso(),
    });
    this.logger.log(`Development admin account created: ${email} (see DEV_ADMIN_* in .env)`);
  }
}
