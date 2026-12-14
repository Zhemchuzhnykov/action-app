import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { CastingsController } from './castings.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.CASTINGS])],
  controllers: [CastingsController],
})
export class CastingsModule {}
