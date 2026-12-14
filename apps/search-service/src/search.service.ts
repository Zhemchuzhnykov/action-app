import { Injectable } from '@nestjs/common';
import {
  SearchDocumentType,
  type Casting,
  type Project,
  type SearchQuery,
  type SearchResult,
  type UserProfile,
} from '@app/contracts';
import { SearchIndex } from './search-index';

/** Maps domain objects (from events) to search documents. */
@Injectable()
export class SearchService {
  constructor(private readonly index: SearchIndex) {}

  search(query: SearchQuery): Promise<SearchResult> {
    return this.index.query(query);
  }

  indexCasting(c: Casting): Promise<void> {
    return this.index.upsert({
      id: c.id,
      type: SearchDocumentType.CASTING,
      title: c.title,
      text: [c.description, ...c.requirements, c.location ?? ''].join(' '),
      facets: { role: c.roleType, location: c.location, payType: c.payType },
      boosted: false,
      updatedAt: c.publishedAt ?? c.createdAt,
    });
  }

  indexProfile(p: UserProfile): Promise<void> {
    return this.index.upsert({
      id: p.userId,
      type: SearchDocumentType.PROFILE,
      title: p.displayName,
      text: [p.bio ?? '', ...p.skills, p.location ?? ''].join(' '),
      facets: { role: p.role, location: p.location, verified: p.verified },
      boosted: false,
      updatedAt: p.updatedAt,
    });
  }

  indexProject(p: Project): Promise<void> {
    return this.index.upsert({
      id: p.id,
      type: SearchDocumentType.PROJECT,
      title: p.title,
      text: [p.description, ...p.positions.filter((x) => !x.isFilled).map((x) => x.title)].join(
        ' ',
      ),
      facets: { location: p.location },
      boosted: false,
      updatedAt: p.createdAt,
    });
  }

  remove(id: string): Promise<void> {
    return this.index.remove(id);
  }

  setBoosted(id: string, boosted: boolean): Promise<void> {
    return this.index.setBoosted(id, boosted);
  }
}
