/**
 * media-service: uploads to object storage (S3), thumbnails, transcoding.
 *
 * Upload flow used by production apps (the file never passes through our API):
 *   1. client -> POST /media/upload-url        : we answer a PRE-SIGNED URL
 *   2. client -> PUT <pre-signed URL>          : file goes straight to S3
 *   3. client -> POST /media/:id/complete      : we queue processing
 *   4. worker  : thumbnails / transcoding, then "media.asset.processed"
 *
 * StorageProvider and MediaProcessor are ports with fake adapters today; use
 * @aws-sdk/client-s3 + @aws-sdk/s3-request-presigner, and sharp/ffmpeg (or AWS
 * MediaConvert) later.
 */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, InMemoryJobQueue, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { MediaController } from './media.controller';
import { MediaProcessor, SimulatedMediaProcessor } from './media.processor';
import { InMemoryMediaRepository, MediaRepository } from './media.repository';
import { MEDIA_QUEUE, MediaService, type MediaJob } from './media.service';
import { FakeObjectStorageProvider, StorageProvider } from './storage.provider';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.MEDIA }),
    HealthModule.register(ServiceName.MEDIA),
  ],
  controllers: [MediaController],
  providers: [
    MediaService,
    { provide: MediaRepository, useClass: InMemoryMediaRepository },
    { provide: StorageProvider, useClass: FakeObjectStorageProvider },
    { provide: MediaProcessor, useClass: SimulatedMediaProcessor },
    { provide: MEDIA_QUEUE, useFactory: () => new InMemoryJobQueue<MediaJob>('media') },
  ],
})
export class MediaModule {}
