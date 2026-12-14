import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MediaPatterns, type MediaAsset, type RequestUploadDto } from '@app/contracts';
import { MediaService } from './media.service';

@Controller()
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @MessagePattern(MediaPatterns.REQUEST_UPLOAD)
  requestUpload(@Payload() p: { ownerId: string; data: RequestUploadDto }): Promise<MediaAsset> {
    return this.media.requestUpload(p.ownerId, p.data);
  }

  @MessagePattern(MediaPatterns.COMPLETE_UPLOAD)
  completeUpload(@Payload() p: { ownerId: string; id: string }): Promise<MediaAsset> {
    return this.media.completeUpload(p.ownerId, p.id);
  }

  @MessagePattern(MediaPatterns.GET)
  get(@Payload('id') id: string): Promise<MediaAsset> {
    return this.media.get(id);
  }
}
