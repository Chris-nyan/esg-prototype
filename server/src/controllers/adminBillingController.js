const { PrismaClient } = require('@prisma/client');
const stripe = require('../config/stripe');
const { ACTIVE_STATUSES } = require('../config/plans');
const { trialInfo } = require('../utils/access');

const prisma = new PrismaClient();

// Statuses that count toward monthly recurring revenue (past_due is still billed, just late).
const MRR_STATUSES = ['active', 'trialing', 'past_due'];
// Statuses an admin should look at.
const ATTENTION_STATUSES = ['past_due', 'unpaid', 'incomplete'];

// Short cache so the overview doesn't call Stripe on every page view.
let cache = { at: 0, subs: null };
const CACHE_MS = 60 * 1000;

const listStripeSubscriptions = async() => {
    if (!stripe) return null;
    if (cache.subs && Date.now() - cache.at < CACHE_MS) return cache.subs;
    const subs = await stripe.subscriptions.list({ status: 'all', limit: 100 }).autoPagingToArray({ limit: 1000 });
    cache = { at: Date.now(), subs };
    return subs;
};

const monthlyAmount = (price) => {
    if (!price || price.unit_amount == null || !price.recurring) return null;
    const amount = price.unit_amount / 100;
    const { interval, interval_count: count = 1 } = price.recurring;
    const perMonth = { day: 30, week: 52 / 12, month: 1, year: 1 / 12 }[interval] || 1;
    return (amount * perMonth) / count;
};

// GET /api/admin/billing/overview?refresh=1
// Company list from our DB (statuses kept in sync by webhooks) joined with live Stripe
// subscription details (amount, card vs invoice) for MRR and the subscriptions table.
exports.getBillingOverview = async(req, res) => {
    try {
        if (req.query.refresh) cache = { at: 0, subs: null };

        const companies = await prisma.company.findMany({
            orderBy: { name: 'asc' },
            select: {
                id: true, name: true, plan: true, subscriptionStatus: true, stripeCustomerId: true,
                stripeSubscriptionId: true, currentPeriodEnd: true, cancelAtPeriodEnd: true, createdAt: true,
                trialEndsAt: true, signupSource: true,
                _count: { select: { users: true } },
            },
        });

        let subsById = new Map();
        let stripeError = null;
        try {
            const subs = await listStripeSubscriptions();
            if (subs) subsById = new Map(subs.map((s) => [s.id, s]));
        } catch (err) {
            console.error('Admin billing overview: Stripe list failed:', err.message);
            stripeError = 'Could not load live data from Stripe; amounts may be missing.';
        }

        const rows = companies.map((c) => {
            const sub = c.stripeSubscriptionId ? subsById.get(c.stripeSubscriptionId) : null;
            const price = sub && sub.items.data[0] && sub.items.data[0].price;
            // App-managed free trials have no Stripe subscription: show them as their own statuses.
            const trial = trialInfo(c);
            const status = trial.onTrial ? 'free_trial' : trial.trialExpired ? 'trial_expired' : (c.subscriptionStatus || 'none');
            return {
                id: c.id,
                name: c.name,
                users: c._count.users,
                plan: c.subscriptionStatus === 'none' ? null : c.plan,
                status,
                trialEndsAt: c.trialEndsAt,
                trialDaysLeft: trial.daysLeft,
                signupSource: c.signupSource,
                method: sub ? (sub.collection_method === 'send_invoice' ? 'invoice' : 'card') : null,
                amount: price && price.unit_amount != null ? price.unit_amount / 100 : null,
                currency: price ? price.currency.toUpperCase() : null,
                interval: price && price.recurring ? price.recurring.interval : null,
                monthly: monthlyAmount(price),
                currentPeriodEnd: c.currentPeriodEnd,
                cancelAtPeriodEnd: c.cancelAtPeriodEnd,
                stripeCustomerId: c.stripeCustomerId,
                stripeSubscriptionId: c.stripeSubscriptionId,
                livemode: sub ? sub.livemode : null,
            };
        });

        const counts = rows.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] || 0) + 1 }), {});
        const mrrRows = rows.filter((r) => MRR_STATUSES.includes(r.status) && r.monthly != null);
        const currencies = [...new Set(mrrRows.map((r) => r.currency))];

        res.json({
            generatedAt: new Date().toISOString(),
            stripeError,
            testMode: process.env.STRIPE_SECRET_KEY ? process.env.STRIPE_SECRET_KEY.startsWith('sk_test_') || process.env.STRIPE_SECRET_KEY.startsWith('rk_test_') : null,
            totals: {
                companies: rows.length,
                active: rows.filter((r) => ACTIVE_STATUSES.includes(r.status)).length,
                attention: rows.filter((r) => ATTENTION_STATUSES.includes(r.status)).length,
                noSubscription: (counts.none || 0) + (counts.canceled || 0) + (counts.incomplete_expired || 0) + (counts.trial_expired || 0),
                trials: counts.free_trial || 0,
                // Single-currency today (THB); if that ever changes, mrr is per currency.
                mrr: currencies.length <= 1 ? mrrRows.reduce((sum, r) => sum + r.monthly, 0) : null,
                mrrByCurrency: currencies.map((cur) => ({ currency: cur, amount: mrrRows.filter((r) => r.currency === cur).reduce((s, r) => s + r.monthly, 0) })),
                currency: currencies[0] || 'THB',
                cancelling: rows.filter((r) => r.cancelAtPeriodEnd && ACTIVE_STATUSES.includes(r.status)).length,
            },
            counts,
            attention: rows.filter((r) => ATTENTION_STATUSES.includes(r.status)),
            rows,
        });
    } catch (error) {
        console.error('Admin billing overview error:', error);
        res.status(500).json({ error: 'Failed to load billing overview.' });
    }
};
