import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { AnalyticsController } from './analytics.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.ANALYTICS])],
  controllers: [AnalyticsController],
})
export class AnalyticsModule {}
