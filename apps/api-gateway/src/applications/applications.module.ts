import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ApplicationsController } from './applications.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.APPLICATIONS])],
  controllers: [ApplicationsController],
})
export class ApplicationsModule {}
