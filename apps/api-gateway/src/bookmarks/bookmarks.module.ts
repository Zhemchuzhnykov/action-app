import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { BookmarksController } from './bookmarks.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.BOOKMARKS])],
  controllers: [BookmarksController],
})
export class BookmarksModule {}
