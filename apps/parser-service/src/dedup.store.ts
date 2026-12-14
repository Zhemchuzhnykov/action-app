/**
 * Remembers fingerprints of castings already extracted, so the same casting
 * cross-posted in five channels becomes ONE card. In production: a Redis
 * `SET key NX EX <ttl>` (atomic "add if absent" with expiry) shared by all
 * parser replicas.
 */
import { Injectable } from '@nestjs/common';

export abstract class DedupStore {
  /** Returns true if the fingerprint was already seen; records it otherwise. */
  abstract checkAndRemember(fingerprint: string): Promise<boolean>;
}

@Injectable()
export class InMemoryDedupStore extends DedupStore {
  private readonly seen = new Set<string>();

  async checkAndRemember(fingerprint: string): Promise<boolean> {
    if (this.seen.has(fingerprint)) return true;
    this.seen.add(fingerprint);
    return false;
  }
}
