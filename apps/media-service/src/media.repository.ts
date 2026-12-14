import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { MediaAsset } from '@app/contracts';

export abstract class MediaRepository extends Repository<MediaAsset> {}

@Injectable()
export class InMemoryMediaRepository
  extends InMemoryRepository<MediaAsset>
  implements MediaRepository {}
