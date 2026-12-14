/**
 * Webhooks: the payment provider calls US. So the route is @Public() (the
 * provider has no JWT) and @SkipThrottle(); trust comes from the signature,
 * which payments-service verifies over the RAW body.
 *
 * RawBodyRequest<Request> + `rawBody: true` in main.ts give access to
 * req.rawBody, the exact bytes received, next to the parsed req.body.
 * @Headers('x-signature') injects one request header.
 */
import { Controller, Headers, HttpCode, Post, Req, type RawBodyRequest } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request } from 'express';
import { InjectServiceClient, Public, ServiceClient } from '@app/common';
import { PaymentsPatterns, ServiceName } from '@app/contracts';

@ApiExcludeController() // not part of the public API documentation
@Public()
@SkipThrottle()
@Controller('webhooks')
export class WebhooksController {
  constructor(
    @InjectServiceClient(ServiceName.PAYMENTS) private readonly payments: ServiceClient,
  ) {}

  @Post('payments')
  @HttpCode(200)
  handle(@Req() req: RawBodyRequest<Request>, @Headers('x-signature') signature?: string) {
    return this.payments.send(PaymentsPatterns.HANDLE_WEBHOOK, {
      rawBody: req.rawBody?.toString('utf8') ?? '',
      signature,
    });
  }
}
