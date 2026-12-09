// Subscription plans sold through Stripe.
// Each plan maps to a recurring Price created in the Stripe Dashboard; put the Price IDs in server/.env.
// `name` is what gets stored in Company.plan (the admin portal displays it).
const PLANS = {
    standard: {
        key: 'standard',
        name: 'Standard',
        priceId: process.env.STRIPE_PRICE_STANDARD,
        aiUsageLimit: 20,
        features: ['GRI & SASB reports', 'Stakeholder surveys', '20 AI generations'],
    },
    multi_entity: {
        key: 'multi_entity',
        name: 'Multi-Entity',
        priceId: process.env.STRIPE_PRICE_MULTI_ENTITY,
        aiUsageLimit: 100,
        features: ['Everything in Standard', 'Multiple entities', '100 AI generations'],
    },
};

// Stripe subscription statuses that count as "paid up".
const ACTIVE_STATUSES = ['active', 'trialing'];

const getPlanByPriceId = (priceId) =>
    Object.values(PLANS).find((p) => p.priceId && p.priceId === priceId) || null;

module.exports = { PLANS, ACTIVE_STATUSES, getPlanByPriceId };
