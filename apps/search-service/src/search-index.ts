import { Injectable } from '@nestjs/common';
import type { SearchDocument, SearchQuery, SearchResult } from '@app/contracts';

export abstract class SearchIndex {
  abstract upsert(doc: SearchDocument): Promise<void>;
  abstract remove(id: string): Promise<void>;
  abstract setBoosted(id: string, boosted: boolean): Promise<void>;
  abstract query(query: SearchQuery): Promise<SearchResult>;
}

const tokenize = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const FACET_NAMES = ['type', 'role', 'location', 'payType'] as const;

@Injectable()
export class InMemorySearchIndex extends SearchIndex {
  private readonly docs = new Map<string, SearchDocument & { tokens: string[] }>();
  /** Boosts may arrive before the document itself, so they are kept apart. */
  private readonly boostedIds = new Set<string>();

  async upsert(doc: SearchDocument): Promise<void> {
    this.docs.set(doc.id, {
      ...doc,
      boosted: this.boostedIds.has(doc.id),
      tokens: tokenize(`${doc.title} ${doc.text}`),
    });
  }

  async remove(id: string): Promise<void> {
    this.docs.delete(id);
  }

  async setBoosted(id: string, boosted: boolean): Promise<void> {
    if (boosted) this.boostedIds.add(id);
    else this.boostedIds.delete(id);
    const doc = this.docs.get(id);
    if (doc) doc.boosted = boosted;
  }

  async query(q: SearchQuery): Promise<SearchResult> {
    const words = tokenize(q.text ?? '');
    const location = q.location?.toLowerCase();
    const matches = [...this.docs.values()].filter(
      (d) =>
        (!q.type || d.type === q.type) &&
        (!q.role || d.facets.role === q.role) &&
        (!q.payType || d.facets.payType === q.payType) &&
        (!location || d.facets.location?.toLowerCase() === location) &&
        // every query word must be a prefix of some token ("dram" finds "drama")
        words.every((w) => d.tokens.some((t) => t.startsWith(w))),
    );

    // Boosted (paid) items first, then the newest.
    matches.sort(
      (a, b) => Number(b.boosted) - Number(a.boosted) || b.updatedAt.localeCompare(a.updatedAt),
    );

    const facets: SearchResult['facets'] = {};
    for (const name of FACET_NAMES) {
      facets[name] = {};
      for (const d of matches) {
        const value = name === 'type' ? d.type : d.facets[name];
        if (value) facets[name][value] = (facets[name][value] ?? 0) + 1;
      }
    }

    const items = matches.slice(0, q.limit ?? 20).map(({ tokens: _tokens, ...doc }) => doc);
    return { total: matches.length, items, facets };
  }
}
