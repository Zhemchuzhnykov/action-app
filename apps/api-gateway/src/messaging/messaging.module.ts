import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { MessagingController } from './messaging.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.MESSAGING])],
  controllers: [MessagingController],
})
export class MessagingModule {}
