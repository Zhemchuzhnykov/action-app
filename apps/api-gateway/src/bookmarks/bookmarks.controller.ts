import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import {
  BookmarksPatterns,
  CreateBookmarkDto,
  CreateSavedSearchDto,
  ServiceName,
  type Bookmark,
  type SavedSearch,
} from '@app/contracts';

@ApiTags('bookmarks')
@ApiBearerAuth()
@Controller()
export class BookmarksController {
  constructor(
    @InjectServiceClient(ServiceName.BOOKMARKS) private readonly bookmarks: ServiceClient,
  ) {}

  @Post('bookmarks')
  add(@CurrentUser('id') userId: string, @Body() dto: CreateBookmarkDto): Promise<Bookmark> {
    return this.bookmarks.send(BookmarksPatterns.ADD, { userId, data: dto });
  }

  @Get('bookmarks')
  list(@CurrentUser('id') userId: string): Promise<Bookmark[]> {
    return this.bookmarks.send(BookmarksPatterns.LIST, { userId });
  }

  @Delete('bookmarks/:id')
  remove(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.bookmarks.send(BookmarksPatterns.REMOVE, { userId, id });
  }

  @Post('saved-searches')
  @ApiOperation({ summary: 'Save a search and get notified about new matches' })
  saveSearch(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateSavedSearchDto,
  ): Promise<SavedSearch> {
    return this.bookmarks.send(BookmarksPatterns.SAVE_SEARCH, { userId, data: dto });
  }

  @Get('saved-searches')
  listSearches(@CurrentUser('id') userId: string): Promise<SavedSearch[]> {
    return this.bookmarks.send(BookmarksPatterns.LIST_SEARCHES, { userId });
  }
}
