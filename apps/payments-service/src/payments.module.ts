/**
 * payments-service: subscriptions ($5-$20/month), one-off boosts ($1-$2) and
 * provider webhooks.
 *
 * PaymentProvider is a port. FakeStripePaymentProvider imitates Stripe's flow
 * (checkout session -> signed webhook) without any network calls. To go live:
 * `npm i stripe`, write StripePaymentProvider (stripe.checkout.sessions.create,
 * stripe.webhooks.constructEvent), and change `useClass`. Card data never
 * touches our servers, which keeps PCI scope with the provider.
 */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { PaymentsController } from './payments.controller';
import {
  CheckoutSessionsRepository,
  InMemoryCheckoutSessionsRepository,
  InMemoryProcessedWebhooksRepository,
  ProcessedWebhooksRepository,
} from './payments.repository';
import { PaymentsService } from './payments.service';
import { FakeStripePaymentProvider } from './providers/fake-stripe.provider';
import { PaymentProvider } from './providers/payment-provider';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.PAYMENTS }),
    HealthModule.register(ServiceName.PAYMENTS),
  ],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    { provide: PaymentProvider, useClass: FakeStripePaymentProvider },
    { provide: CheckoutSessionsRepository, useClass: InMemoryCheckoutSessionsRepository },
    { provide: ProcessedWebhooksRepository, useClass: InMemoryProcessedWebhooksRepository },
  ],
})
export class PaymentsModule {}
