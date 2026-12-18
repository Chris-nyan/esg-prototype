
// One rule for "may this company use the product (write access)?":
// a paid-up Stripe subscription, OR an unexpired app trial for a company that has never subscribed.
const trialInfo = (company, now = new Date()) => {
    const neverSubscribed = !company.subscriptionStatus || company.subscriptionStatus === 'none';
    const onTrial = Boolean(neverSubscribed && company.trialEndsAt && new Date(company.trialEndsAt) > now);
    const daysLeft = onTrial ? Math.max(0, Math.ceil((new Date(company.trialEndsAt) - now) / 86400000)) : 0;
    const trialExpired = Boolean(neverSubscribed && company.trialEndsAt && new Date(company.trialEndsAt) <= now);
    return { onTrial, daysLeft, trialExpired };
};

// Credits era: every company can always use the product (the Free plan is the floor);
// what they can do is limited by plan limits and credits instead of read-only mode.
// (trialInfo is kept for legacy trial companies and reporting.)
const hasAccess = (company) => Boolean(company);

// Self-serve signups are always enforced (their trial must end); companies RecyGlo created
// are only enforced once BILLING_ENFORCED=true.
const isEnforced = (company) => process.env.BILLING_ENFORCED === 'true' || Boolean(company && company.signupSource === 'self_serve');

module.exports = { hasAccess, trialInfo, isEnforced };
