import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { UsersController } from './users.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.USERS])],
  controllers: [UsersController],
})
export class UsersModule {}
