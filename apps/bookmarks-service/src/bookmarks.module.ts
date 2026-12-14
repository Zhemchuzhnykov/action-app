/** bookmarks-service: bookmarks and saved searches (with "new match" alerts). */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { BookmarksController } from './bookmarks.controller';
import {
  BookmarksRepository,
  InMemoryBookmarksRepository,
  InMemorySavedSearchesRepository,
  SavedSearchesRepository,
} from './bookmarks.repository';
import { BookmarksService } from './bookmarks.service';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.BOOKMARKS }),
    HealthModule.register(ServiceName.BOOKMARKS),
  ],
  controllers: [BookmarksController],
  providers: [
    BookmarksService,
    { provide: BookmarksRepository, useClass: InMemoryBookmarksRepository },
    { provide: SavedSearchesRepository, useClass: InMemorySavedSearchesRepository },
  ],
})
export class BookmarksModule {}
