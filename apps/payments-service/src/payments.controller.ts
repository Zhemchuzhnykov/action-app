import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PaymentsPatterns, type CheckoutSession, type CreateCheckoutDto } from '@app/contracts';
import { PaymentsService } from './payments.service';

@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @MessagePattern(PaymentsPatterns.CREATE_CHECKOUT)
  createCheckout(
    @Payload() p: { userId: string; data: CreateCheckoutDto },
  ): Promise<CheckoutSession> {
    return this.payments.createCheckout(p.userId, p.data);
  }

  @MessagePattern(PaymentsPatterns.HANDLE_WEBHOOK)
  handleWebhook(@Payload() p: { rawBody: string; signature?: string }) {
    return this.payments.handleWebhook(p.rawBody, p.signature);
  }

  @MessagePattern(PaymentsPatterns.LIST_MINE)
  listMine(@Payload('userId') userId: string): Promise<CheckoutSession[]> {
    return this.payments.listMine(userId);
  }
}
