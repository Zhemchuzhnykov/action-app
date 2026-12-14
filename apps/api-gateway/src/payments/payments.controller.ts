import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import {
  CreateCheckoutDto,
  PaymentsPatterns,
  ServiceName,
  type CheckoutSession,
} from '@app/contracts';

@ApiTags('payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(
    @InjectServiceClient(ServiceName.PAYMENTS) private readonly payments: ServiceClient,
  ) {}

  @Post('checkout')
  @ApiOperation({ summary: 'Start paying for a subscription or a boost' })
  checkout(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCheckoutDto,
  ): Promise<CheckoutSession> {
    return this.payments.send(PaymentsPatterns.CREATE_CHECKOUT, { userId, data: dto });
  }

  @Get('me')
  mine(@CurrentUser('id') userId: string): Promise<CheckoutSession[]> {
    return this.payments.send(PaymentsPatterns.LIST_MINE, { userId });
  }
}
