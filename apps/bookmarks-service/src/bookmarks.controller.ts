import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  BookmarksPatterns,
  Events,
  type Bookmark,
  type CreateBookmarkDto,
  type CreateSavedSearchDto,
  type DomainEvent,
  type SavedSearch,
} from '@app/contracts';
import { BookmarksService } from './bookmarks.service';

@Controller()
export class BookmarksController {
  constructor(private readonly bookmarksService: BookmarksService) {}

  @MessagePattern(BookmarksPatterns.ADD)
  add(@Payload() p: { userId: string; data: CreateBookmarkDto }): Promise<Bookmark> {
    return this.bookmarksService.add(p.userId, p.data);
  }

  @MessagePattern(BookmarksPatterns.LIST)
  list(@Payload('userId') userId: string): Promise<Bookmark[]> {
    return this.bookmarksService.list(userId);
  }

  @MessagePattern(BookmarksPatterns.REMOVE)
  remove(@Payload() p: { userId: string; id: string }) {
    return this.bookmarksService.remove(p.userId, p.id);
  }

  @MessagePattern(BookmarksPatterns.SAVE_SEARCH)
  saveSearch(@Payload() p: { userId: string; data: CreateSavedSearchDto }): Promise<SavedSearch> {
    return this.bookmarksService.saveSearch(p.userId, p.data);
  }

  @MessagePattern(BookmarksPatterns.LIST_SEARCHES)
  listSearches(@Payload('userId') userId: string): Promise<SavedSearch[]> {
    return this.bookmarksService.listSearches(userId);
  }

  @EventPattern(Events.CASTING_PUBLISHED)
  async onCastingPublished(@Payload() event: DomainEvent<typeof Events.CASTING_PUBLISHED>) {
    await this.bookmarksService.notifyMatchingSearches(event.payload.casting);
  }
}
