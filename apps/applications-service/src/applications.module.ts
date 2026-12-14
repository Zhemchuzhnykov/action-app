/**
 * applications-service: apply, shortlist, accept or reject, status tracking.
 *
 * New here: a SERVICE THAT CALLS ANOTHER SERVICE. Before accepting an
 * application it asks castings-service whether the casting exists and is open,
 * using the same ServiceClientsModule the API gateway uses. Service-to-service
 * request-response is fine for reads like this; for reactions ("something
 * happened") prefer events.
 */
import { Module } from '@nestjs/common';
import {
  EventBusModule,
  HealthModule,
  ServiceClientsModule,
  SharedConfigModule,
} from '@app/common';
import { ServiceName } from '@app/contracts';
import { ApplicationsController } from './applications.controller';
import { ApplicationsRepository, InMemoryApplicationsRepository } from './applications.repository';
import { ApplicationsService } from './applications.service';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.APPLICATIONS }),
    HealthModule.register(ServiceName.APPLICATIONS),
    ServiceClientsModule.register([ServiceName.CASTINGS]),
  ],
  controllers: [ApplicationsController],
  providers: [
    ApplicationsService,
    { provide: ApplicationsRepository, useClass: InMemoryApplicationsRepository },
  ],
})
export class ApplicationsModule {}
