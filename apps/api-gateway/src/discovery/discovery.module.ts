import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { SearchController } from './search.controller';
import { FeedController } from './feed.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.SEARCH, ServiceName.RECOMMENDATION])],
  controllers: [SearchController, FeedController],
})
export class DiscoveryModule {}
