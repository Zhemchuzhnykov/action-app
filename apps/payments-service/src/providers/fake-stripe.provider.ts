/**
 * Development payment provider. Webhooks are signed with HMAC-SHA256 over the
 * RAW request body, which is why the API gateway is created with
 * `rawBody: true`: re-serialising parsed JSON would change the bytes and break
 * the signature. (Stripe works the same way.)
 *
 * To simulate a payment, send the webhook yourself; `npm run demo` shows how.
 */
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  PaymentProvider,
  type ProviderCheckout,
  type ProviderWebhookEvent,
} from './payment-provider';

@Injectable()
export class FakeStripePaymentProvider extends PaymentProvider {
  private readonly webhookSecret: string;

  constructor(config: ConfigService) {
    super();
    this.webhookSecret = config.get<string>('PAYMENTS_WEBHOOK_SECRET', 'whsec_dev_secret');
  }

  async createCheckout(input: { sessionId: string }): Promise<ProviderCheckout> {
    return { checkoutUrl: `https://checkout.example.test/pay/${input.sessionId}` };
  }

  parseWebhook(rawBody: string, signature: string | undefined): ProviderWebhookEvent {
    const expected = createHmac('sha256', this.webhookSecret).update(rawBody).digest('hex');
    const valid =
      !!signature &&
      signature.length === expected.length &&
      timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    if (!valid) {
      throw new BadRequestException('Invalid webhook signature');
    }
    return JSON.parse(rawBody) as ProviderWebhookEvent;
  }
}
