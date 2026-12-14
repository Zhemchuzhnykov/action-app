import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventBus, newId, nowIso } from '@app/common';
import {
  Events,
  type Bookmark,
  type Casting,
  type CreateBookmarkDto,
  type CreateSavedSearchDto,
  type SavedSearch,
} from '@app/contracts';
import { BookmarksRepository, SavedSearchesRepository } from './bookmarks.repository';
import { castingMatchesQuery } from './saved-search.matcher';

@Injectable()
export class BookmarksService {
  constructor(
    private readonly bookmarks: BookmarksRepository,
    private readonly savedSearches: SavedSearchesRepository,
    private readonly events: EventBus,
  ) {}

  async add(userId: string, dto: CreateBookmarkDto): Promise<Bookmark> {
    const [existing] = await this.bookmarks.findMany(
      (b) => b.userId === userId && b.targetType === dto.targetType && b.targetId === dto.targetId,
    );
    if (existing) return existing; // adding twice is harmless
    return this.bookmarks.save({ id: newId(), userId, ...dto, createdAt: nowIso() });
  }

  list(userId: string): Promise<Bookmark[]> {
    return this.bookmarks.findMany((b) => b.userId === userId);
  }

  async remove(userId: string, id: string): Promise<{ removed: true }> {
    const bookmark = await this.bookmarks.findById(id);
    if (!bookmark) throw new NotFoundException(`Bookmark ${id} not found`);
    if (bookmark.userId !== userId) throw new ForbiddenException('Not your bookmark');
    await this.bookmarks.delete(id);
    return { removed: true };
  }

  saveSearch(userId: string, dto: CreateSavedSearchDto): Promise<SavedSearch> {
    return this.savedSearches.save({
      id: newId(),
      userId,
      name: dto.name,
      query: { ...dto.query },
      notify: dto.notify ?? true,
      createdAt: nowIso(),
    });
  }

  listSearches(userId: string): Promise<SavedSearch[]> {
    return this.savedSearches.findMany((s) => s.userId === userId);
  }

  /** A casting was published: alert everyone whose saved search matches it. */
  async notifyMatchingSearches(casting: Casting): Promise<void> {
    const searches = await this.savedSearches.findMany((s) => s.notify);
    for (const search of searches) {
      if (search.userId !== casting.ownerId && castingMatchesQuery(search.query, casting)) {
        await this.events.publish(Events.SAVED_SEARCH_MATCHED, {
          userId: search.userId,
          savedSearchId: search.id,
          savedSearchName: search.name,
          castingId: casting.id,
          castingTitle: casting.title,
        });
      }
    }
  }
}
