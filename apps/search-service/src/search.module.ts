/**
 * search-service: a faceted index kept in sync from the other services' events.
 *
 * It owns NO source data. It builds its own read-optimised copy (a "projection")
 * from events: castings.casting.published, users.profile.updated, and so on.
 * This is the CQRS idea: writes happen in the owning service, reads that need
 * a different shape (full-text, facets) are served from a projection.
 *
 * SearchIndex is a port: InMemorySearchIndex today; an OpenSearch,
 * Elasticsearch or Meilisearch adapter later.
 */
import { Module } from '@nestjs/common';
import { HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { InMemorySearchIndex, SearchIndex } from './search-index';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';

@Module({
  // No EventBusModule: search-service only CONSUMES events, it publishes none.
  imports: [SharedConfigModule.forRoot(), HealthModule.register(ServiceName.SEARCH)],
  controllers: [SearchController],
  providers: [SearchService, { provide: SearchIndex, useClass: InMemorySearchIndex }],
})
export class SearchModule {}
