/**
 * Entry point of castings-service. `nest start castings-service` (or
 * `node dist/apps/castings-service/main.js`) runs this file.
 *
 * All domain services start through the shared bootstrapMicroservice() helper
 * (libs/common/src/bootstrap/bootstrap-microservice.ts). Read it once: it
 * explains NestFactory.createMicroservice, global filters and shutdown hooks.
 */
import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { CastingsModule } from './castings.module';

void bootstrapMicroservice(CastingsModule, ServiceName.CASTINGS);
