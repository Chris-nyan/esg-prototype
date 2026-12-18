// Compatibility layer over config/pricing.js (the single source of truth for plans and credits).
const { PLANS: ALL_PLANS, planForPriceId } = require('./pricing');

// Paid plans (purchasable through Stripe).
const PLANS = { standard: ALL_PLANS.standard, pro: ALL_PLANS.pro };

// Stripe subscription statuses that count as "paid up".
const ACTIVE_STATUSES = ['active', 'trialing'];

// Legacy app-managed trial (pre-credits). New signups start on the Free plan instead.
const TRIAL = { days: Number(process.env.TRIAL_DAYS) || 14, aiUsageLimit: 10, seats: 5 };

const NAME_TO_KEY = { Free: 'free', Standard: 'standard', Pro: 'pro', 'Multi-Entity': 'pro' }; // Multi-Entity = old name for Pro

const RANK = { free: 0, standard: 1, pro: 2 };

// Plan from an active Stripe subscription (or free).
const paidPlanKey = (company) => (company && ACTIVE_STATUSES.includes(company.subscriptionStatus) ? NAME_TO_KEY[company.plan] || 'standard' : 'free');

// Unexpired complimentary plan (launch offer), or null.
const compPlanKeyFor = (company, now = new Date()) => (company && company.compPlanKey && company.compPlanUntil && new Date(company.compPlanUntil) > now && ALL_PLANS[company.compPlanKey] ? company.compPlanKey : null);

// Effective plan key: the better of the paid plan and an unexpired complimentary plan.
const planKeyFor = (company, now = new Date()) => {
    if (!company) return 'free';
    const paid = paidPlanKey(company);
    const comp = compPlanKeyFor(company, now);
    return comp && RANK[comp] > RANK[paid] ? comp : paid;
};
// True when the effective plan comes from the complimentary offer (not from payment).
const onComplimentary = (company, now = new Date()) => planKeyFor(company, now) !== paidPlanKey(company);
const limitsFor = (company) => ALL_PLANS[planKeyFor(company)].limits;
const seatLimitFor = (company) => limitsFor(company).users;
const getPlanByPriceId = planForPriceId;

module.exports = { PLANS, ALL_PLANS, ACTIVE_STATUSES, TRIAL, planKeyFor, paidPlanKey, onComplimentary, limitsFor, seatLimitFor, getPlanByPriceId };
