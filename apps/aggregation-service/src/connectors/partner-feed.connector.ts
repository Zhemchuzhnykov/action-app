import { Injectable } from '@nestjs/common';
import { AggregationSourceKind } from '@app/contracts';
import { FakeConnectorBase } from './fake-connector.base';

/** Development stand-in for the PartnerFeed integration. */
@Injectable()
export class PartnerFeedConnector extends FakeConnectorBase {
  readonly kind = AggregationSourceKind.PARTNER_FEED;

  protected offset(): number {
    return 3;
  }
}
