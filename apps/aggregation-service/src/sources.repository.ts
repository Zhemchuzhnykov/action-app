import { Injectable } from '@nestjs/common';
import { InMemoryRepository, newId, Repository } from '@app/common';
import { AggregationSourceKind, type AggregationSource } from '@app/contracts';

export abstract class SourcesRepository extends Repository<AggregationSource> {}

/** Starts with a few example sources so the pipeline has something to crawl. */
@Injectable()
export class InMemorySourcesRepository
  extends InMemoryRepository<AggregationSource>
  implements SourcesRepository
{
  constructor() {
    super();
    const seed: Array<Omit<AggregationSource, 'id'>> = [
      {
        kind: AggregationSourceKind.TELEGRAM,
        name: 'Kyiv castings (Telegram)',
        handle: '@kyiv_castings_example',
        enabled: true,
      },
      {
        kind: AggregationSourceKind.FACEBOOK,
        name: 'Ukrainian film crew (Facebook group)',
        handle: 'ua-film-crew-example',
        enabled: true,
      },
      {
        kind: AggregationSourceKind.INSTAGRAM,
        name: 'Casting agency (Instagram)',
        handle: '@casting_agency_example',
        enabled: true,
      },
      {
        kind: AggregationSourceKind.PARTNER_FEED,
        name: 'Partner agency feed',
        handle: 'https://partner.example.test/feed.json',
        enabled: true,
      },
    ];
    for (const source of seed) {
      const id = newId();
      this.items.set(id, { id, ...source });
    }
  }
}
