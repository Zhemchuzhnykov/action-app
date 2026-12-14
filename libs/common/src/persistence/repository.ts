/**
 * =============================================================================
 *  REPOSITORY "port" + in-memory "adapter"
 * =============================================================================
 * The boilerplate has no database yet. Every service stores its data through a
 * repository whose ABSTRACT class is the injection token, and binds it to an
 * in-memory implementation in its module:
 *
 *   providers: [{ provide: CastingsRepository, useClass: InMemoryCastingsRepository }]
 *
 * To add PostgreSQL later (TypeORM, Prisma, Drizzle, MikroORM...), write a
 * `PostgresCastingsRepository extends CastingsRepository` and change only that
 * `useClass`. The service classes that inject CastingsRepository do not change.
 *
 * Methods are async on purpose: real databases are async, so callers are
 * already written the right way.
 */
export interface Identifiable {
  id: string;
}

export abstract class Repository<T extends Identifiable> {
  abstract findById(id: string): Promise<T | undefined>;
  abstract findMany(predicate?: (entity: T) => boolean): Promise<T[]>;
  abstract save(entity: T): Promise<T>;
  abstract delete(id: string): Promise<boolean>;
  abstract count(predicate?: (entity: T) => boolean): Promise<number>;
}

/** A Map-backed repository. Data is lost when the process restarts. */
export class InMemoryRepository<T extends Identifiable> extends Repository<T> {
  protected readonly items = new Map<string, T>();

  async findById(id: string): Promise<T | undefined> {
    const item = this.items.get(id);
    // structuredClone: callers get a copy, like rows from a database, so they
    // cannot change stored data by accident without calling save().
    return item ? structuredClone(item) : undefined;
  }

  async findMany(predicate: (entity: T) => boolean = () => true): Promise<T[]> {
    return [...this.items.values()].filter(predicate).map((item) => structuredClone(item));
  }

  async save(entity: T): Promise<T> {
    this.items.set(entity.id, structuredClone(entity));
    return entity;
  }

  async delete(id: string): Promise<boolean> {
    return this.items.delete(id);
  }

  async count(predicate: (entity: T) => boolean = () => true): Promise<number> {
    return [...this.items.values()].filter(predicate).length;
  }
}

/** Sorts newest first by an ISO date field, then slices a page. */
export function paginate<T>(items: T[], limit = 20, offset = 0) {
  return { items: items.slice(offset, offset + limit), total: items.length, limit, offset };
}
