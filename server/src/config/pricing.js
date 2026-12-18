// ============================================================================
// PRICING — single source of truth (MOCK VALUES, pending management decisions).
// Based on the "Sana Terra ESG Reporting" proposal (14 Dec 2026). Change numbers
// here only; code reads everything from this file.
// ============================================================================

// Plans. Free has no Stripe price. Amounts are for display (Stripe holds the charged prices).
const PLANS = {
    free: {
        key: 'free', name: 'Free', priceId: null, monthly: { usd: 0, thb: 0 },
        credits: 1000, creditsRecurring: false, // granted once per organization
        limits: { users: 1, entities: 1, sites: 1 },
        overage: false, // free plans can't exceed an output's included rows
        features: ['Materiality, surveys & ESG data', 'AI drafting (100 credits each)', 'PDF report & data checks'],
    },
    standard: {
        key: 'standard', name: 'Standard', priceId: process.env.STRIPE_PRICE_STANDARD, monthly: { usd: 20, thb: 690 },
        credits: 10000, creditsRecurring: true,
        limits: { users: 5, entities: 1, sites: 3 },
        overage: true,
        features: ['Everything in Free', 'Carbon footprint (Scope 1 + 2)', 'PDF, PowerPoint & Excel outputs', 'Larger outputs (extra rows)'],
    },
    pro: {
        key: 'pro', name: 'Pro', priceId: process.env.STRIPE_PRICE_PRO, monthly: { usd: 100, thb: 3490 },
        credits: 60000, creditsRecurring: true,
        limits: { users: 20, entities: 5, sites: 20 },
        overage: true,
        features: ['Everything in Standard', 'Multiple entities (equity share)', 'Advanced packs: group reports (coming soon)'],
    },
};

// Credit costs. "Rows" = data points included in the output (answered disclosure fields,
// ESG data metrics or carbon activity records). Paid plans pay `perExtraRows` for each
// started block of `extraRowsBlock` rows above the included amount.
const COSTS = {
    snapshot: { base: 500, includedRows: 100, plans: ['free', 'standard', 'pro'] }, // summaries, Excel exports
    report: { base: 1000, includedRows: 1000, plans: ['free', 'standard', 'pro'] }, // full ESG report, ISO 14064-1 carbon report
    advanced_pack: { base: 3000, includedRows: 5000, plans: ['pro'] }, // consolidated group packs (Pro, not built yet)
    perExtraRows: 250,
    extraRowsBlock: 1000,
    aiRevision: 100, // each AI drafting / AI suggestion request
};

// Companies that existed before credits launched: complimentary plan for N days.
const LAUNCH_COMPLIMENTARY = { plan: 'pro', days: 90 }; // applied by migrations 20261218090000_credits + 20261218120000_launch_pro

// Old Stripe prices still on existing subscriptions -> plan key ("price_x:standard,price_y:pro").
const legacyPriceMap = () => Object.fromEntries((process.env.STRIPE_LEGACY_PRICE_MAP || '')
    .split(',').map((p) => p.trim().split(':')).filter((p) => p.length === 2 && p[0] && PLANS[p[1]]));

const planForPriceId = (priceId) => {
    if (!priceId) return null;
    const direct = Object.values(PLANS).find((p) => p.priceId && p.priceId === priceId);
    if (direct) return direct;
    const legacy = legacyPriceMap()[priceId];
    return legacy ? PLANS[legacy] : null;
};

// Credits an output costs on a plan. Returns { cost } or { error }.
const outputCost = (kind, rows, planKey) => {
    const c = COSTS[kind];
    if (!c) return { error: 'unknown_output' };
    if (!c.plans.includes(planKey)) return { error: 'plan_not_allowed' };
    const extraRows = Math.max(0, rows - c.includedRows);
    if (extraRows > 0 && !PLANS[planKey].overage) return { error: 'rows_over_free_limit', includedRows: c.includedRows };
    const blocks = Math.ceil(extraRows / COSTS.extraRowsBlock);
    return { cost: c.base + blocks * COSTS.perExtraRows, base: c.base, extraBlocks: blocks, includedRows: c.includedRows };
};

module.exports = { PLANS, COSTS, LAUNCH_COMPLIMENTARY, planForPriceId, outputCost };
