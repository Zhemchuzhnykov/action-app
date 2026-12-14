import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { ModerationItem, Report } from '@app/contracts';

export abstract class ModerationItemsRepository extends Repository<ModerationItem> {}
@Injectable()
export class InMemoryModerationItemsRepository
  extends InMemoryRepository<ModerationItem>
  implements ModerationItemsRepository {}

export abstract class ReportsRepository extends Repository<Report> {}
@Injectable()
export class InMemoryReportsRepository
  extends InMemoryRepository<Report>
  implements ReportsRepository {}

export interface UserBlock {
  id: string; // = blocked user id
  reason: string;
  blockedBy: string;
  createdAt: string;
}
export abstract class BlocksRepository extends Repository<UserBlock> {}
@Injectable()
export class InMemoryBlocksRepository
  extends InMemoryRepository<UserBlock>
  implements BlocksRepository {}
