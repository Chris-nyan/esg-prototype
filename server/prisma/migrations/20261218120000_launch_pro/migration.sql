-- Launch offer upgraded: every company that exists today gets Pro free for 90 days
-- (previously Standard). Clearing creditPeriodEnd makes the next credits check start a
-- fresh Pro allowance (leftover credits are logged as expired, then 60,000 granted).
UPDATE "Company"
SET "compPlanKey" = 'pro',
    "compPlanUntil" = NOW() + INTERVAL '90 days',
    "creditPeriodEnd" = NULL;
