/** Prices from the business model. Amounts are in cents to avoid float errors. */
import { BoostTarget, PlanTier } from '@app/contracts';

export const CURRENCY = 'usd';

export const PLAN_PRICES: Record<
  PlanTier.PRO | PlanTier.STUDIO,
  { amountCents: number; label: string }
> = {
  [PlanTier.PRO]: { amountCents: 500, label: 'Pro: more visibility for talent ($5/month)' },
  [PlanTier.STUDIO]: { amountCents: 2000, label: 'Studio: tools for project owners ($20/month)' },
};

export const BOOST_PRICES: Record<BoostTarget, { amountCents: number; durationDays: number }> = {
  [BoostTarget.CASTING]: { amountCents: 200, durationDays: 7 },
  [BoostTarget.PROJECT]: { amountCents: 200, durationDays: 7 },
  [BoostTarget.PROFILE]: { amountCents: 100, durationDays: 7 },
};

export const SUBSCRIPTION_PERIOD_DAYS = 30;
