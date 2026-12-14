/**
 * GET /api/health           -> is the gateway itself up?
 * GET /api/health/services  -> pings all 19 services in parallel.
 *
 * Shows two things:
 *  - VERSION_NEUTRAL: this controller answers without the /v1 prefix.
 *  - ModuleRef: a provider that lets you look up other providers at runtime
 *    by token. Useful when the list of dependencies is dynamic (here, one
 *    client per service), where constructor injection would be clumsy.
 */
import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public, serviceClientToken, ServiceClient } from '@app/common';
import { ALL_SERVICES, type ServiceHealth } from '@app/contracts';

@ApiTags('health')
@Public()
@SkipThrottle()
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(private readonly moduleRef: ModuleRef) {}

  @Get()
  @ApiOperation({ summary: 'Gateway liveness probe' })
  check(): ServiceHealth {
    return { service: 'api-gateway', status: 'ok', timestamp: new Date().toISOString() };
  }

  @Get('services')
  @ApiOperation({ summary: 'Ping every microservice' })
  async services(): Promise<{ up: number; down: number; services: ServiceHealth[] }> {
    const results = await Promise.all(
      ALL_SERVICES.map((service) =>
        // strict: false -> also search providers exported by imported modules.
        this.moduleRef.get<ServiceClient>(serviceClientToken(service), { strict: false }).ping(),
      ),
    );
    const up = results.filter((r) => r.status === 'ok').length;
    return { up, down: results.length - up, services: results };
  }
}
