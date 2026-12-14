import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import { MediaPatterns, RequestUploadDto, ServiceName, type MediaAsset } from '@app/contracts';

@ApiTags('media')
@ApiBearerAuth()
@Controller('media')
export class MediaController {
  constructor(@InjectServiceClient(ServiceName.MEDIA) private readonly media: ServiceClient) {}

  @Post('upload-url')
  @ApiOperation({ summary: 'Step 1: get a pre-signed URL to upload a photo/video/showreel' })
  requestUpload(
    @CurrentUser('id') ownerId: string,
    @Body() dto: RequestUploadDto,
  ): Promise<MediaAsset> {
    return this.media.send(MediaPatterns.REQUEST_UPLOAD, { ownerId, data: dto });
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Step 3: tell us the upload finished (starts processing)' })
  complete(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MediaAsset> {
    return this.media.send(MediaPatterns.COMPLETE_UPLOAD, { ownerId, id });
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<MediaAsset> {
    return this.media.send(MediaPatterns.GET, { id });
  }
}
