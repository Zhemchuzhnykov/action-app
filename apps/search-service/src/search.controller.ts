/**
 * Mostly EVENT handlers: this is how the index stays in sync. Note
 * @EventPattern([a, b]): one handler can subscribe to several patterns.
 */
import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  Events,
  SearchPatterns,
  type DomainEvent,
  type SearchQuery,
  type SearchResult,
} from '@app/contracts';
import { SearchService } from './search.service';

@Controller()
export class SearchController {
  constructor(private readonly search: SearchService) {}

  @MessagePattern(SearchPatterns.QUERY)
  query(@Payload() query: SearchQuery): Promise<SearchResult> {
    return this.search.search(query);
  }

  @EventPattern(Events.CASTING_PUBLISHED)
  onCastingPublished(@Payload() e: DomainEvent<typeof Events.CASTING_PUBLISHED>) {
    return this.search.indexCasting(e.payload.casting);
  }

  @EventPattern(Events.CASTING_CLOSED)
  onCastingClosed(@Payload() e: DomainEvent<typeof Events.CASTING_CLOSED>) {
    return this.search.remove(e.payload.castingId);
  }

  @EventPattern(Events.PROFILE_UPDATED)
  onProfileUpdated(@Payload() e: DomainEvent<typeof Events.PROFILE_UPDATED>) {
    return this.search.indexProfile(e.payload.profile);
  }

  @EventPattern([Events.PROJECT_CREATED, Events.PROJECT_POSITION_OPENED])
  onProjectChanged(
    @Payload()
    e: DomainEvent<typeof Events.PROJECT_CREATED | typeof Events.PROJECT_POSITION_OPENED>,
  ) {
    return this.search.indexProject(e.payload.project);
  }

  @EventPattern([Events.BOOST_ACTIVATED, Events.BOOST_EXPIRED])
  onBoostChanged(
    @Payload() e: DomainEvent<typeof Events.BOOST_ACTIVATED | typeof Events.BOOST_EXPIRED>,
  ) {
    return this.search.setBoosted(e.payload.targetId, e.name === Events.BOOST_ACTIVATED);
  }
}
