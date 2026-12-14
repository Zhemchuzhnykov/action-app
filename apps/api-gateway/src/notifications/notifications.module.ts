import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.NOTIFICATION])],
  controllers: [NotificationsController],
})
export class NotificationsModule {}
