import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export abstract class StorageProvider {
  abstract createPresignedUpload(
    key: string,
    contentType: string,
  ): Promise<{ url: string; expiresAt: string }>;
  abstract publicUrl(key: string): string;
}

/** Builds realistic-looking URLs; nothing is stored anywhere. */
@Injectable()
export class FakeObjectStorageProvider extends StorageProvider {
  private readonly bucket: string;
  private readonly cdnBaseUrl: string;

  constructor(config: ConfigService) {
    super();
    this.bucket = config.get<string>('MEDIA_BUCKET', 'action-media-dev');
    this.cdnBaseUrl = config.get<string>('MEDIA_CDN_BASE_URL', 'https://cdn.example.test');
  }

  async createPresignedUpload(key: string): Promise<{ url: string; expiresAt: string }> {
    const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
    return {
      url: `https://${this.bucket}.storage.example.test/${encodeURI(key)}?X-Fake-Signature=dev&expires=${encodeURIComponent(expiresAt)}`,
      expiresAt,
    };
  }

  publicUrl(key: string): string {
    return `${this.cdnBaseUrl}/${encodeURI(key)}`;
  }
}
