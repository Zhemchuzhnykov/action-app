import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import { EventBus, JobQueue, newId, nowIso, type Job } from '@app/common';
import {
  Events,
  MediaKind,
  MediaStatus,
  type MediaAsset,
  type RequestUploadDto,
} from '@app/contracts';
import { MediaProcessor } from './media.processor';
import { MediaRepository } from './media.repository';
import { StorageProvider } from './storage.provider';

export interface MediaJob {
  assetId: string;
}
export const MEDIA_QUEUE = Symbol('MEDIA_QUEUE');

const MB = 1024 * 1024;
const LIMITS: Record<MediaKind, { mime: RegExp; maxBytes: number }> = {
  [MediaKind.PHOTO]: { mime: /^image\//, maxBytes: 10 * MB },
  [MediaKind.VIDEO]: { mime: /^video\//, maxBytes: 500 * MB },
  [MediaKind.SHOWREEL]: { mime: /^video\//, maxBytes: 500 * MB },
  [MediaKind.DOCUMENT]: { mime: /^application\/pdf$/, maxBytes: 20 * MB },
};

@Injectable()
export class MediaService implements OnModuleInit {
  constructor(
    private readonly assets: MediaRepository,
    private readonly storage: StorageProvider,
    private readonly processor: MediaProcessor,
    private readonly events: EventBus,
    @Inject(MEDIA_QUEUE) private readonly queue: JobQueue<MediaJob>,
  ) {}

  onModuleInit(): void {
    this.queue.process((job) => this.processAsset(job));
  }

  async requestUpload(ownerId: string, dto: RequestUploadDto): Promise<MediaAsset> {
    const limit = LIMITS[dto.kind];
    if (!limit.mime.test(dto.contentType)) {
      throw new BadRequestException(
        `A ${dto.kind} must have a content type matching ${limit.mime}`,
      );
    }
    if (dto.sizeBytes > limit.maxBytes) {
      throw new BadRequestException(`A ${dto.kind} may be at most ${limit.maxBytes / MB} MB`);
    }
    const id = newId();
    const storageKey = `${ownerId}/${id}/${dto.fileName}`;
    const { url } = await this.storage.createPresignedUpload(storageKey, dto.contentType);
    const asset: MediaAsset = {
      id,
      ownerId,
      kind: dto.kind,
      status: MediaStatus.AWAITING_UPLOAD,
      fileName: dto.fileName,
      contentType: dto.contentType,
      sizeBytes: dto.sizeBytes,
      storageKey,
      uploadUrl: url,
      thumbnails: [],
      createdAt: nowIso(),
    };
    return this.assets.save(asset);
  }

  async completeUpload(ownerId: string, id: string): Promise<MediaAsset> {
    const asset = await this.get(id);
    if (asset.ownerId !== ownerId) throw new ForbiddenException('Not your file');
    if (asset.status !== MediaStatus.AWAITING_UPLOAD) {
      throw new ConflictException(`Upload already completed (status: ${asset.status})`);
    }
    // Real version: check the object exists in the bucket (HeadObject) first.
    asset.status = MediaStatus.PROCESSING;
    asset.uploadUrl = undefined;
    await this.assets.save(asset);
    await this.queue.add('process-media', { assetId: asset.id });
    return asset;
  }

  async get(id: string): Promise<MediaAsset> {
    const asset = await this.assets.findById(id);
    if (!asset) throw new NotFoundException(`Media asset ${id} not found`);
    return asset;
  }

  /** Queue worker. */
  private async processAsset(job: Job<MediaJob>): Promise<void> {
    const asset = await this.get(job.data.assetId);
    const url = this.storage.publicUrl(asset.storageKey);
    asset.thumbnails = await this.processor.process(asset, url);
    asset.url = url;
    asset.status = MediaStatus.READY;
    await this.assets.save(asset);
    await this.events.publish(Events.MEDIA_PROCESSED, { asset, kind: asset.kind });
  }
}
