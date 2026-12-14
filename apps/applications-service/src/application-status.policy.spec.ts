/**
 * Example UNIT TEST (Jest). Run all tests with `npm test`.
 * A pure function needs no NestJS testing utilities at all; see
 * apps/auth-service/src/auth.service.spec.ts for testing a provider with
 * Test.createTestingModule().
 */
import { ApplicationStatus } from '@app/contracts';
import { canTransition } from './application-status.policy';

describe('canTransition', () => {
  it('lets the casting owner shortlist a submitted application', () => {
    expect(
      canTransition('casting_owner', ApplicationStatus.SUBMITTED, ApplicationStatus.SHORTLISTED),
    ).toBe(true);
  });

  it('does not let the applicant accept their own application', () => {
    expect(
      canTransition('applicant', ApplicationStatus.SUBMITTED, ApplicationStatus.ACCEPTED),
    ).toBe(false);
  });

  it('lets the applicant withdraw while the decision is pending', () => {
    expect(
      canTransition('applicant', ApplicationStatus.SHORTLISTED, ApplicationStatus.WITHDRAWN),
    ).toBe(true);
  });

  it('treats accepted and rejected as final', () => {
    expect(
      canTransition('casting_owner', ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED),
    ).toBe(false);
    expect(
      canTransition('applicant', ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN),
    ).toBe(false);
  });
});
