/**
 * The application "state machine" as a pure function: who may move an
 * application from which status to which. Pure functions like this are the
 * easiest code to unit-test (see application-status.policy.spec.ts).
 */
import { ApplicationStatus } from '@app/contracts';

export type ApplicationActor = 'casting_owner' | 'applicant';

const TRANSITIONS: Record<
  ApplicationActor,
  Partial<Record<ApplicationStatus, ApplicationStatus[]>>
> = {
  casting_owner: {
    [ApplicationStatus.SUBMITTED]: [
      ApplicationStatus.SHORTLISTED,
      ApplicationStatus.ACCEPTED,
      ApplicationStatus.REJECTED,
    ],
    [ApplicationStatus.SHORTLISTED]: [ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED],
  },
  applicant: {
    [ApplicationStatus.SUBMITTED]: [ApplicationStatus.WITHDRAWN],
    [ApplicationStatus.SHORTLISTED]: [ApplicationStatus.WITHDRAWN],
  },
};

export function canTransition(
  actor: ApplicationActor,
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  return TRANSITIONS[actor][from]?.includes(to) ?? false;
}
