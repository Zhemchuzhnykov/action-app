/**
 * HealthModule.register(serviceName): adds a `health.check` message handler to
 * a service. The API gateway calls it on every service for
 * GET /api/health/services.
 *
 * Shows that a library can ship CONTROLLERS, not only providers: any module
 * that imports HealthModule gets HealthController's handlers registered.
 * (For HTTP health checks in production also look at @nestjs/terminus.)
 */
import { Controller, DynamicModule, Inject, Module } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SharedPatterns, type ServiceHealth, type ServiceName } from '@app/contracts';

const HEALTH_SERVICE_NAME = Symbol('HEALTH_SERVICE_NAME');

// @Controller() marks a class whose methods handle incoming requests. In a
// microservice, handlers are selected by @MessagePattern / @EventPattern
// instead of by URL, so no route path is needed.
@Controller()
class HealthController {
  private readonly startedAt = Date.now();

  constructor(@Inject(HEALTH_SERVICE_NAME) private readonly service: ServiceName) {}

  @MessagePattern(SharedPatterns.HEALTH)
  check(): ServiceHealth {
    return {
      service: this.service,
      status: 'ok',
      uptimeSeconds: Math.round((Date.now() - this.startedAt) / 1000),
      timestamp: new Date().toISOString(),
    };
  }
}

@Module({})
export class HealthModule {
  static register(service: ServiceName): DynamicModule {
    return {
      module: HealthModule,
      controllers: [HealthController],
      providers: [{ provide: HEALTH_SERVICE_NAME, useValue: service }],
    };
  }
}
