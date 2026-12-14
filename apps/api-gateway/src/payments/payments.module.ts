import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { PaymentsController } from './payments.controller';
import { WebhooksController } from './webhooks.controller';
import { EntitlementsController } from './entitlements.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.PAYMENTS, ServiceName.ENTITLEMENTS])],
  controllers: [PaymentsController, WebhooksController, EntitlementsController],
})
export class PaymentsModule {}
