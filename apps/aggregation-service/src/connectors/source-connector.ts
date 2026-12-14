/**
 * The "port" every source connector implements. A real Telegram connector
 * would use the Bot API or MTProto (with permission from channel owners), a
 * Facebook/Instagram connector the Graph API, a partner feed an HTTP fetch.
 * The architecture document says: use official APIs and partnerships.
 */
import type { AggregationSource, AggregationSourceKind, RawPost } from '@app/contracts';

export abstract class SourceConnector {
  abstract readonly kind: AggregationSourceKind;
  abstract fetchNewPosts(source: AggregationSource, since?: string): Promise<RawPost[]>;
}

/** Injection token of the array with every registered connector. */
export const SOURCE_CONNECTORS = Symbol('SOURCE_CONNECTORS');
