// Compatibility layer over config/pricing.js (the single source of truth for plans and credits).
const { PLANS: ALL_PLANS, planForPriceId } = require('./pricing');

// Paid plans (purchasable through Stripe).
const PLANS = { standard: ALL_PLANS.standard, pro: ALL_PLANS.pro };

// Stripe subscription statuses that count as "paid up".
const ACTIVE_STATUSES = ['active', 'trialing'];

// Legacy app-managed trial (pre-credits). New signups start on the Free plan instead.
const TRIAL = { days: Number(process.env.TRIAL_DAYS) || 14, aiUsageLimit: 10, seats: 5 };

const NAME_TO_KEY = { Free: 'free', Standard: 'standard', Pro: 'pro', 'Multi-Entity': 'pro' }; // Multi-Entity = old name for Pro

// Effective plan key from the company row: paid subscription > complimentary plan > free.
const planKeyFor = (company, now = new Date()) => {
    if (!company) return 'free';
    if (ACTIVE_STATUSES.includes(company.subscriptionStatus)) return NAME_TO_KEY[company.plan] || 'standard';
    if (company.compPlanKey && company.compPlanUntil && new Date(company.compPlanUntil) > now && ALL_PLANS[company.compPlanKey]) return company.compPlanKey;
    return 'free';
};
const limitsFor = (company) => ALL_PLANS[planKeyFor(company)].limits;
const seatLimitFor = (company) => limitsFor(company).users;
const getPlanByPriceId = planForPriceId;

module.exports = { PLANS, ALL_PLANS, ACTIVE_STATUSES, TRIAL, planKeyFor, limitsFor, seatLimitFor, getPlanByPriceId };
