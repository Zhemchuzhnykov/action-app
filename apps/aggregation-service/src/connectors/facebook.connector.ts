import { Injectable } from '@nestjs/common';
import { AggregationSourceKind } from '@app/contracts';
import { FakeConnectorBase } from './fake-connector.base';

/** Development stand-in for the Facebook integration. */
@Injectable()
export class FacebookConnector extends FakeConnectorBase {
  readonly kind = AggregationSourceKind.FACEBOOK;

  protected offset(): number {
    return 0;
  }
}
