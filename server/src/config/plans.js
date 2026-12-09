// Subscription plans sold through Stripe.
// Each plan maps to a recurring Price created in the Stripe Dashboard; put the Price IDs in server/.env.
// `name` is what gets stored in Company.plan (the admin portal displays it).
const PLANS = {
    standard: {
        key: 'standard',
        name: 'Standard',
        priceId: process.env.STRIPE_PRICE_STANDARD,
        aiUsageLimit: 20,
        seats: 5,
        features: ['GRI & SASB reports', 'Stakeholder surveys', '20 AI generations', 'Up to 5 team members'],
    },
    multi_entity: {
        key: 'multi_entity',
        name: 'Multi-Entity',
        priceId: process.env.STRIPE_PRICE_MULTI_ENTITY,
        aiUsageLimit: 100,
        seats: 20,
        features: ['Everything in Standard', 'Multiple entities', '100 AI generations', 'Up to 20 team members'],
    },
};

// Stripe subscription statuses that count as "paid up".
const ACTIVE_STATUSES = ['active', 'trialing'];

// App-managed free trial for self-serve signups (no Stripe objects until they choose a plan).
const TRIAL = {
    days: Number(process.env.TRIAL_DAYS) || 14,
    aiUsageLimit: 10,
    seats: 5,
};

// Seat limit: the subscribed plan's, else the trial's/Standard's.
const seatLimitFor = (company) => {
    const plan = Object.values(PLANS).find((p) => p.name === company.plan);
    return (plan && ACTIVE_STATUSES.includes(company.subscriptionStatus)) ? plan.seats : TRIAL.seats;
};

const getPlanByPriceId = (priceId) =>
    Object.values(PLANS).find((p) => p.priceId && p.priceId === priceId) || null;

module.exports = { PLANS, ACTIVE_STATUSES, TRIAL, seatLimitFor, getPlanByPriceId };
