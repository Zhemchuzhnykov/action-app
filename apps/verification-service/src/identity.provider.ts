import { Injectable } from '@nestjs/common';
import type { VerificationCheck } from '@app/contracts';

/** Port for ID-document verification (KYC). */
export abstract class IdentityProvider {
  abstract startCheck(userId: string): Promise<VerificationCheck[]>;
}

/** Development adapter: no vendor yet, so a moderator reviews documents by hand. */
@Injectable()
export class ManualReviewIdentityProvider extends IdentityProvider {
  async startCheck(): Promise<VerificationCheck[]> {
    return [{ name: 'identity-document', passed: false, details: 'Awaiting manual review' }];
  }
}
