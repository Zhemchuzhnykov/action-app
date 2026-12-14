import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '@app/common';

/** GET /admin/health - liveness probe for the load balancer (no auth). */
@ApiTags('health')
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class AdminHealthController {
  @Public()
  @Get()
  health() {
    return { status: 'ok', service: 'admin-api', time: new Date().toISOString() };
  }
}
