/**
 * =============================================================================
 *  CastingsModule - the ROOT MODULE of castings-service
 * =============================================================================
 * castings-service is the REFERENCE SERVICE of this boilerplate: its files
 * carry the most detailed explanations. The other services follow exactly the
 * same structure:
 *
 *   main.ts                 -> starts the app
 *   <name>.module.ts        -> wires everything together (this file)
 *   <name>.controller.ts    -> receives messages and events (transport layer)
 *   <name>.service.ts       -> business rules (no transport details)
 *   <name>.repository.ts    -> data access (in memory for now)
 *
 * A MODULE is a class decorated with @Module(). It is how NestJS organises an
 * application into cohesive blocks. Its metadata:
 *
 *  - imports:     other modules whose EXPORTED providers this module needs.
 *  - controllers: classes that handle incoming requests (HTTP routes,
 *                 microservice messages). NestJS instantiates them for you.
 *  - providers:   classes/values the DI container creates and injects:
 *                 services, repositories, helpers... Anything @Injectable().
 *  - exports:     the subset of providers other modules may use when they
 *                 import this one. (A root module rarely exports anything.)
 *
 * The DI container builds a graph from this metadata. When it creates
 * CastingsController it sees the constructor needs a CastingsService, creates
 * it first (which needs CastingsRepository and EventBus), and so on. By
 * default every provider is a SINGLETON: one instance shared by the whole app.
 */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { CastingsController } from './castings.controller';
import { CastingsRepository, InMemoryCastingsRepository } from './castings.repository';
import { CastingsService } from './castings.service';

@Module({
  imports: [
    // Global configuration (ConfigService, typed config namespaces).
    SharedConfigModule.forRoot(),
    // Global EventBus; `service` is written into every event's `source`.
    EventBusModule.forRoot({ service: ServiceName.CASTINGS }),
    // Adds the shared 'health.check' message handler.
    HealthModule.register(ServiceName.CASTINGS),
  ],
  controllers: [CastingsController],
  providers: [
    // SHORTHAND form: `CastingsService` means
    // { provide: CastingsService, useClass: CastingsService }.
    CastingsService,
    // LONG form: the token (CastingsRepository, an abstract class) differs
    // from the class actually instantiated. Swap useClass for a database-backed
    // repository later; nothing else changes.
    { provide: CastingsRepository, useClass: InMemoryCastingsRepository },
  ],
})
export class CastingsModule {}
