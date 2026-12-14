import { Injectable } from '@nestjs/common';
import { AggregationSourceKind } from '@app/contracts';
import { FakeConnectorBase } from './fake-connector.base';

/** Development stand-in for the Instagram integration. */
@Injectable()
export class InstagramConnector extends FakeConnectorBase {
  readonly kind = AggregationSourceKind.INSTAGRAM;

  protected offset(): number {
    return 2;
  }
}
