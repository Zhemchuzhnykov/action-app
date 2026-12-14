import { Injectable } from '@nestjs/common';
import { AggregationSourceKind } from '@app/contracts';
import { FakeConnectorBase } from './fake-connector.base';

/** Development stand-in for the Telegram integration. */
@Injectable()
export class TelegramConnector extends FakeConnectorBase {
  readonly kind = AggregationSourceKind.TELEGRAM;

  protected offset(): number {
    return 0;
  }
}
