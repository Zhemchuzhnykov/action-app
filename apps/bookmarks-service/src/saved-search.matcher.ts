import { SearchDocumentType, type Casting, type SearchQuery } from '@app/contracts';

/** Does a newly published casting match a user's saved search? */
export function castingMatchesQuery(query: SearchQuery, casting: Casting): boolean {
  if (query.type && query.type !== SearchDocumentType.CASTING) return false;
  if (query.role && query.role !== casting.roleType) return false;
  if (query.payType && query.payType !== casting.payType) return false;
  if (query.location && query.location.toLowerCase() !== casting.location?.toLowerCase()) {
    return false;
  }
  if (query.text) {
    const haystack = `${casting.title} ${casting.description}`.toLowerCase();
    return query.text
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every((word) => haystack.includes(word));
  }
  return true;
}
