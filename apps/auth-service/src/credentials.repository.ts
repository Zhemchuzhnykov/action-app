import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { UserRole } from '@app/contracts';

/** Internal record. Never returned to other services as-is (it has the hash). */
export interface UserCredentials {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  displayName: string;
  blocked: boolean;
  createdAt: string;
}

export abstract class CredentialsRepository extends Repository<UserCredentials> {
  abstract findByEmail(email: string): Promise<UserCredentials | undefined>;
}

@Injectable()
export class InMemoryCredentialsRepository
  extends InMemoryRepository<UserCredentials>
  implements CredentialsRepository
{
  async findByEmail(email: string): Promise<UserCredentials | undefined> {
    const [match] = await this.findMany((c) => c.email === email.toLowerCase());
    return match;
  }
}

/** Refresh tokens are stored as a SHA-256 hash (id), never in plain text. */
export interface RefreshTokenRecord {
  id: string;
  userId: string;
  expiresAt: string;
}

export abstract class RefreshTokenRepository extends Repository<RefreshTokenRecord> {}

@Injectable()
export class InMemoryRefreshTokenRepository
  extends InMemoryRepository<RefreshTokenRecord>
  implements RefreshTokenRepository {}
