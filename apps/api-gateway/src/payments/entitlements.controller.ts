import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import { EntitlementsPatterns, ServiceName, type Entitlements } from '@app/contracts';

@ApiTags('payments')
@ApiBearerAuth()
@Controller('entitlements')
export class EntitlementsController {
  constructor(
    @InjectServiceClient(ServiceName.ENTITLEMENTS) private readonly entitlements: ServiceClient,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'My plan, unlocked features and active boosts' })
  mine(@CurrentUser('id') userId: string): Promise<Entitlements> {
    return this.entitlements.send(EntitlementsPatterns.GET, { userId });
  }

  @Get('me/features/:feature')
  check(@CurrentUser('id') userId: string, @Param('feature') feature: string) {
    return this.entitlements.send(EntitlementsPatterns.CHECK_FEATURE, { userId, feature });
  }
}
