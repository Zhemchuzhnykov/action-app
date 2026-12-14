/** The payments "port": what we need from Stripe or any local provider. */
export interface ProviderCheckout {
  checkoutUrl: string;
}

export interface ProviderWebhookEvent {
  id: string;
  type: 'checkout.session.completed' | 'checkout.session.expired' | string;
  data: { sessionId: string };
}

export abstract class PaymentProvider {
  abstract createCheckout(input: {
    sessionId: string;
    amountCents: number;
    currency: string;
    description: string;
    mode: 'subscription' | 'payment';
  }): Promise<ProviderCheckout>;

  /** Verifies the signature and parses the event. Throws if it is forged. */
  abstract parseWebhook(rawBody: string, signature: string | undefined): ProviderWebhookEvent;
}
