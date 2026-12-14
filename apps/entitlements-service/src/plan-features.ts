/** Feature flags unlocked by each plan. Clients and services check these names. */
import { PlanTier } from '@app/contracts';

const FREE = ['apply_to_castings', 'create_profile', 'basic_search', 'saved_searches'];
const PRO = [
  ...FREE,
  'unlimited_applications',
  'profile_spotlight',
  'see_profile_viewers',
  'priority_notifications',
  'advanced_filters',
];
const STUDIO = [...PRO, 'unlimited_projects', 'applicant_tracking', 'team_seats'];

export const PLAN_FEATURES: Record<PlanTier, string[]> = {
  [PlanTier.FREE]: FREE,
  [PlanTier.PRO]: PRO,
  [PlanTier.STUDIO]: STUDIO,
};
