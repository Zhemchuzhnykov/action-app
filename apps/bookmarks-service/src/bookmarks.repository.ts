import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { Bookmark, SavedSearch } from '@app/contracts';

export abstract class BookmarksRepository extends Repository<Bookmark> {}

@Injectable()
export class InMemoryBookmarksRepository
  extends InMemoryRepository<Bookmark>
  implements BookmarksRepository {}

export abstract class SavedSearchesRepository extends Repository<SavedSearch> {}

@Injectable()
export class InMemorySavedSearchesRepository
  extends InMemoryRepository<SavedSearch>
  implements SavedSearchesRepository {}
