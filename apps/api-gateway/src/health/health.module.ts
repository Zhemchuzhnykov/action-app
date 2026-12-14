import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ALL_SERVICES } from '@app/contracts';
import { HealthController } from './health.controller';

@Module({
  // The health endpoint needs a client for EVERY service.
  imports: [ServiceClientsModule.register([...ALL_SERVICES])],
  controllers: [HealthController],
})
export class HealthModule {}
