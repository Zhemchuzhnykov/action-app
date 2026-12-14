import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { MediaController } from './media.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.MEDIA])],
  controllers: [MediaController],
})
export class MediaModule {}
