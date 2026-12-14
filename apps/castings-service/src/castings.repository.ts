/**
 * Data access for castings. See libs/common/src/persistence/repository.ts for
 * why the abstract class is the injection token.
 */
import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import { CastingStatus, type Casting } from '@app/contracts';

/** The "port": what the service needs from storage. */
export abstract class CastingsRepository extends Repository<Casting> {
  abstract findPublished(): Promise<Casting[]>;
}

/**
 * The in-memory "adapter".
 * @Injectable() marks a class the DI container may create and inject into
 * others. Strictly it is only required when the class itself has constructor
 * dependencies, but adding it always is the convention.
 */
@Injectable()
export class InMemoryCastingsRepository
  extends InMemoryRepository<Casting>
  implements CastingsRepository
{
  async findPublished(): Promise<Casting[]> {
    return this.findMany((c) => c.status === CastingStatus.PUBLISHED);
  }
}
