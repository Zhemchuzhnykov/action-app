import { Injectable, Logger } from '@nestjs/common';
import { MediaKind, type MediaAsset } from '@app/contracts';

export abstract class MediaProcessor {
  /** Returns the URLs of generated thumbnails/renditions. */
  abstract process(asset: MediaAsset, publicUrl: string): Promise<string[]>;
}

@Injectable()
export class SimulatedMediaProcessor extends MediaProcessor {
  private readonly logger = new Logger(SimulatedMediaProcessor.name);

  async process(asset: MediaAsset, publicUrl: string): Promise<string[]> {
    await new Promise((resolve) => setTimeout(resolve, 200)); // pretend to work
    if (asset.kind === MediaKind.PHOTO) {
      this.logger.log(`(fake) thumbnails for ${asset.fileName}`);
      return [`${publicUrl}?w=200`, `${publicUrl}?w=800`];
    }
    if (asset.kind === MediaKind.VIDEO || asset.kind === MediaKind.SHOWREEL) {
      this.logger.log(`(fake) transcoding ${asset.fileName} to 720p/1080p`);
      return [`${publicUrl}.720p.mp4`, `${publicUrl}.1080p.mp4`, `${publicUrl}.poster.jpg`];
    }
    return [];
  }
}
