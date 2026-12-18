const { PrismaClient } = require('@prisma/client');
const stripe = require('../config/stripe');
const { PLANS, ALL_PLANS, ACTIVE_STATUSES, getPlanByPriceId, planKeyFor } = require('../config/plans');
const { COSTS } = require('../config/pricing');
const credits = require('../services/credits');
const CURRENCIES = ['thb', 'usd'];
const pickCurrency = (c) => (CURRENCIES.includes(String(c || '').toLowerCase()) ? String(c).toLowerCase() : 'thb');
const { hasAccess, trialInfo, isEnforced } = require('../utils/access');

const prisma = new PrismaClient();

const clientUrl = () => process.env.CLIENT_URL || 'http://localhost:5173';

const requireStripe = (res) => {
    if (stripe) return true;
    res.status(503).json({ error: 'Billing is not configured on the server (missing STRIPE_SECRET_KEY).' });
    return false;
};

const requireCompanyAdmin = (req, res) => {
    if (req.user.role === 'COMPANY_ADMIN' && req.user.companyId) return true;
    res.status(403).json({ error: 'Only company admins can manage billing.' });
    return false;
};

// Reuse the company's Stripe customer, or create one on first checkout.
const getOrCreateCustomer = async(company, email) => {
    if (company.stripeCustomerId) return company.stripeCustomerId;

    const customer = await stripe.customers.create({
        name: company.name,
        email,
        metadata: { companyId: company.id },
    });
    await prisma.company.update({
        where: { id: company.id },
        data: { stripeCustomerId: customer.id },
    });
    return customer.id;
};

// GET /api/billing/plans  (public; for the pricing page) — amounts from Stripe, cached 10 min
let plansCache = { at: 0, data: null };
exports.getPublicPlans = (req, res) => {
    res.json({
        plans: Object.values(ALL_PLANS).map((p) => ({ key: p.key, name: p.name, monthly: p.monthly, credits: p.credits, creditsRecurring: p.creditsRecurring, limits: p.limits, features: p.features, purchasable: Boolean(p.priceId) })),
        costs: COSTS,
        currencies: CURRENCIES,
    });
};

// GET /api/billing/status
exports.getBillingStatus = async(req, res) => {
    try {
        if (!req.user.companyId) return res.status(404).json({ error: 'No company for this account.' });

        const company = await prisma.company.findUnique({
            where: { id: req.user.companyId },
            select: {
                name: true,
                plan: true,
                subscriptionStatus: true,
                currentPeriodEnd: true,
                cancelAtPeriodEnd: true,
                stripeCustomerId: true,
                stripeSubscriptionId: true,
                logoUrl: true,
                trialEndsAt: true,
                signupSource: true,
                compPlanKey: true,
                compPlanUntil: true,
                aiUsageCount: true,
                aiUsageLimit: true,
            },
        });
        if (!company) return res.status(404).json({ error: 'Company not found.' });

        const { stripeCustomerId, stripeSubscriptionId, ...rest } = company;

        // Self-serve invoice subscription awaiting its first payment: hand back the invoice link.
        let pendingInvoiceUrl = null;
        if (stripe && company.subscriptionStatus === 'incomplete' && stripeSubscriptionId) {
            try {
                const sub = await stripe.subscriptions.retrieve(stripeSubscriptionId, { expand: ['latest_invoice'] });
                if (sub.latest_invoice && sub.latest_invoice.status === 'open') pendingInvoiceUrl = sub.latest_invoice.hosted_invoice_url;
            } catch (err) {
                console.warn('Could not load pending invoice:', err.message);
            }
        }

        res.json({
            ...rest,
            pendingInvoiceUrl,
            isActive: ACTIVE_STATUSES.includes(company.subscriptionStatus),
            hasAccess: hasAccess(company),
            ...(() => { const t = trialInfo(company); return { onTrial: t.onTrial, trialDaysLeft: t.daysLeft, trialExpired: t.trialExpired }; })(),
            hasBillingAccount: Boolean(stripeCustomerId),
            enforced: isEnforced(company),
            billingConfigured: Boolean(stripe),
            canManage: req.user.role === 'COMPANY_ADMIN',
            credits: await (async() => {
                const st = await credits.ensureCredits(req.user.companyId);
                return { planKey: st.planKey, planName: st.plan.name, balance: st.balance, allowance: st.plan.credits, recurring: st.plan.creditsRecurring, periodEnd: st.periodEnd, limits: st.plan.limits, complimentaryUntil: st.planKey === company.compPlanKey && !ACTIVE_STATUSES.includes(company.subscriptionStatus) ? company.compPlanUntil : null };
            })(),
            plans: Object.values(PLANS).map(({ key, name, features, aiUsageLimit, priceId }) => ({
                key,
                name,
                features,
                aiUsageLimit,
                available: Boolean(priceId),
            })),
        });
    } catch (error) {
        console.error('Billing status error:', error);
        res.status(500).json({ error: 'Failed to load billing status.' });
    }
};

// POST /api/billing/checkout  { planKey }
exports.createCheckoutSession = async(req, res) => {
    if (!requireStripe(res) || !requireCompanyAdmin(req, res)) return;

    const plan = PLANS[req.body.planKey];
    if (!plan || !plan.priceId) return res.status(400).json({ error: 'Unknown or unavailable plan.' });

    try {
        const company = await prisma.company.findUnique({ where: { id: req.user.companyId } });
        if (!company) return res.status(404).json({ error: 'Company not found.' });

        // Already subscribed: plan changes and cancellation go through the Customer Portal.
        if (ACTIVE_STATUSES.includes(company.subscriptionStatus)) {
            return res.status(409).json({ error: 'Your company already has an active subscription. Use "Manage billing" to change plans.' });
        }
        if (company.subscriptionStatus === 'incomplete' && company.stripeSubscriptionId) {
            return res.status(409).json({ error: 'An invoice is already awaiting payment. Pay it, or cancel it to choose another option.' });
        }

        const customerId = await getOrCreateCustomer(company, req.user.email);

        const session = await stripe.checkout.sessions.create({
            mode: 'subscription',
            customer: customerId,
            line_items: [{ price: plan.priceId, quantity: 1 }],
            currency: pickCurrency(req.body.currency), // THB (PromptPay-friendly) or USD via the price's currency options
            client_reference_id: company.id,
            metadata: { companyId: company.id, planKey: plan.key },
            subscription_data: { metadata: { companyId: company.id, planKey: plan.key } },
            allow_promotion_codes: true,
            // Tags sessions in the Stripe Dashboard so this flow can be tracked (API >= 2026-03-25)
            integration_identifier: 'esg_saas_subscription_checkout_qkvmrtzb',
            success_url: `${clientUrl()}/app/billing?status=success`,
            cancel_url: `${clientUrl()}/app/billing?status=cancelled`,
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error('Checkout session error:', error);
        res.status(500).json({ error: 'Failed to start checkout.' });
    }
};

// POST /api/billing/portal
exports.createPortalSession = async(req, res) => {
    if (!requireStripe(res) || !requireCompanyAdmin(req, res)) return;

    try {
        const company = await prisma.company.findUnique({ where: { id: req.user.companyId } });
        if (!company || !company.stripeCustomerId) {
            return res.status(400).json({ error: 'No billing account yet. Choose a plan first.' });
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: company.stripeCustomerId,
            return_url: `${clientUrl()}/app/billing`,
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error('Portal session error:', error);
        res.status(500).json({ error: 'Failed to open billing portal.' });
    }
};

// Invoice -> subscription ID (newer API versions nest it under parent.subscription_details).
const invoiceSubscriptionId = (invoice) => {
    const nested = invoice.parent && invoice.parent.subscription_details && invoice.parent.subscription_details.subscription;
    const sub = nested || invoice.subscription;
    if (!sub) return null;
    return typeof sub === 'string' ? sub : sub.id;
};

// Create an invoice-billed subscription and finalize + email its first invoice right away
// (Stripe otherwise leaves it as a draft for ~1 hour). The hosted invoice page offers card and
// PromptPay. selfServe=true keeps the company "incomplete" until that first invoice is paid.
const createSendInvoiceSubscription = async({ company, plan, email, daysUntilDue, selfServe, currency }) => {
    const customerId = await getOrCreateCustomer(company, email);
    await stripe.customers.update(customerId, { email });

    const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: plan.priceId }],
        currency: pickCurrency(currency),
        collection_method: 'send_invoice',
        days_until_due: daysUntilDue,
        metadata: { companyId: company.id, planKey: plan.key, selfServe: selfServe ? 'true' : 'false' },
    });

    const latestId = typeof subscription.latest_invoice === 'string' ? subscription.latest_invoice : subscription.latest_invoice.id;
    let invoice = await stripe.invoices.retrieve(latestId);
    if (invoice.status === 'draft') invoice = await stripe.invoices.finalizeInvoice(invoice.id);
    if (invoice.status === 'open') {
        try {
            invoice = await stripe.invoices.sendInvoice(invoice.id);
        } catch (err) {
            console.warn('Invoice finalized but email not sent:', err.message);
        }
    }

    // Webhooks will also deliver this, but sync now so the UI updates immediately.
    await syncSubscription(subscription);
    return { subscription, invoice };
};

// POST /api/billing/invoice-checkout  { planKey }  (COMPANY_ADMIN)
// Self-serve "pay by invoice": returns the hosted invoice URL, where the customer can pay by PromptPay or card.
exports.createInvoiceCheckout = async(req, res) => {
    if (!requireStripe(res) || !requireCompanyAdmin(req, res)) return;

    const plan = PLANS[req.body.planKey];
    if (!plan || !plan.priceId) return res.status(400).json({ error: 'Unknown or unavailable plan.' });

    try {
        const company = await prisma.company.findUnique({ where: { id: req.user.companyId } });
        if (!company) return res.status(404).json({ error: 'Company not found.' });
        if (ACTIVE_STATUSES.includes(company.subscriptionStatus)) {
            return res.status(409).json({ error: 'Your company already has an active subscription. Use "Manage billing" to change plans.' });
        }

        // Already waiting on an invoice: send them back to it instead of creating another.
        if (company.subscriptionStatus === 'incomplete' && company.stripeSubscriptionId) {
            const existing = await stripe.subscriptions.retrieve(company.stripeSubscriptionId, { expand: ['latest_invoice'] });
            if (existing.status !== 'canceled' && existing.latest_invoice && existing.latest_invoice.status === 'open') {
                return res.json({ url: existing.latest_invoice.hosted_invoice_url });
            }
        }

        const { invoice } = await createSendInvoiceSubscription({ company, plan, email: req.user.email, daysUntilDue: 7, selfServe: true, currency: req.body.currency });
        if (!invoice.hosted_invoice_url) return res.status(500).json({ error: 'Invoice was created but has no payment page yet.' });

        res.json({ url: invoice.hosted_invoice_url });
    } catch (error) {
        console.error('Invoice checkout error:', error);
        res.status(500).json({ error: 'Failed to create invoice.' });
    }
};

// POST /api/billing/cancel-pending  (COMPANY_ADMIN) — drop an unpaid self-serve invoice subscription.
exports.cancelPendingInvoice = async(req, res) => {
    if (!requireStripe(res) || !requireCompanyAdmin(req, res)) return;

    try {
        const company = await prisma.company.findUnique({ where: { id: req.user.companyId } });
        if (!company || company.subscriptionStatus !== 'incomplete' || !company.stripeSubscriptionId) {
            return res.status(400).json({ error: 'There is no pending invoice to cancel.' });
        }

        const sub = await stripe.subscriptions.retrieve(company.stripeSubscriptionId, { expand: ['latest_invoice'] });
        if (sub.metadata.selfServe !== 'true') return res.status(400).json({ error: 'This subscription is managed by RecyGlo. Please contact support.' });
        if (sub.latest_invoice && sub.latest_invoice.status === 'open') await stripe.invoices.voidInvoice(sub.latest_invoice.id);
        if (sub.status !== 'canceled') await syncSubscription(await stripe.subscriptions.cancel(sub.id));

        res.json({ ok: true });
    } catch (error) {
        console.error('Cancel pending invoice error:', error);
        res.status(500).json({ error: 'Failed to cancel the pending invoice.' });
    }
};

// POST /api/admin/companies/:id/invoice-subscription  { planKey, billingEmail, daysUntilDue }
// SUPER_ADMIN only (mounted under adminRoutes). For enterprise clients who pay by emailed invoice
// (hosted invoice page: card / PromptPay, as enabled in Dashboard > Settings > Billing > Invoices).
exports.createInvoicedSubscription = async(req, res) => {
    if (!requireStripe(res)) return;

    const { planKey, billingEmail } = req.body;
    const daysUntilDue = Number(req.body.daysUntilDue) || 30;
    const plan = PLANS[planKey];
    if (!plan || !plan.priceId) return res.status(400).json({ error: 'Unknown or unavailable plan.' });
    if (!billingEmail) return res.status(400).json({ error: 'A billing email is required to send invoices.' });
    if (daysUntilDue < 1 || daysUntilDue > 365) return res.status(400).json({ error: 'Days until due must be between 1 and 365.' });

    try {
        const company = await prisma.company.findUnique({ where: { id: req.params.id } });
        if (!company) return res.status(404).json({ error: 'Company not found.' });
        if (ACTIVE_STATUSES.includes(company.subscriptionStatus)) {
            return res.status(409).json({ error: 'This company already has an active subscription.' });
        }

        const { subscription } = await createSendInvoiceSubscription({ company, plan, email: billingEmail, daysUntilDue, selfServe: false, currency: req.body.currency });

        res.status(201).json({ subscriptionId: subscription.id, status: subscription.status });
    } catch (error) {
        console.error('Invoiced subscription error:', error);
        res.status(500).json({ error: error.message || 'Failed to create invoiced subscription.' });
    }
};

// Copy a Stripe subscription's state onto the Company row.
const syncSubscription = async(subscription) => {
    const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;
    const metaCompanyId = subscription.metadata && subscription.metadata.companyId;

    // Resolve through Stripe's object graph (customer ID -> Company); metadata is only a fallback.
    let company = await prisma.company.findUnique({ where: { stripeCustomerId: customerId } });
    if (!company && metaCompanyId) {
        company = await prisma.company.findUnique({ where: { id: metaCompanyId } });
    }

    if (!company) {
        console.warn(`Stripe webhook: no company for subscription ${subscription.id} (customer ${customerId})`);
        return;
    }

    const item = subscription.items && subscription.items.data[0];
    const plan = item ? getPlanByPriceId(item.price.id) : null;
    // Newer Stripe API versions put current_period_end on the subscription item.
    const periodEnd = (item && item.current_period_end) || subscription.current_period_end;

    // Stripe marks invoice-billed subscriptions "active" before anything is paid. For self-serve
    // ones, hold access ("incomplete") until the first invoice is paid; renewals get normal grace.
    let status = subscription.status;
    if (status === 'active' && subscription.metadata && subscription.metadata.selfServe === 'true' && subscription.latest_invoice) {
        const invoice = typeof subscription.latest_invoice === 'string' ?
            await stripe.invoices.retrieve(subscription.latest_invoice) :
            subscription.latest_invoice;
        if (invoice.billing_reason === 'subscription_create' && invoice.status !== 'paid') status = 'incomplete';
    }

    const data = {
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscription.id,
        subscriptionStatus: status,
        currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
        cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
    };
    if (plan) data.plan = plan.name;

    const beforeKey = planKeyFor(company);
    const updated = await prisma.company.update({ where: { id: company.id }, data });
    const afterKey = planKeyFor(updated);
    // Mid-period upgrade (e.g. Standard -> Pro): top up by the allowance difference now.
    if (beforeKey !== afterKey && ACTIVE_STATUSES.includes(status) && ALL_PLANS[beforeKey].creditsRecurring && company.creditPeriodEnd && new Date(company.creditPeriodEnd) > new Date()) {
        await credits.topUpForUpgrade(company.id, beforeKey, afterKey);
    }
    return updated;
};

// POST /api/billing/webhook  (raw body — mounted before express.json() in server.js)
exports.handleWebhook = async(req, res) => {
    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
        return res.status(503).send('Billing not configured');
    }

    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        console.error('Stripe webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
        switch (event.type) {
            case 'checkout.session.completed':
            case 'checkout.session.async_payment_succeeded':
            case 'checkout.session.async_payment_failed': {
                // Access is driven by the subscription's own status (not payment_status), so an
                // async payment method that later fails moves the subscription out of active.
                const session = event.data.object;
                if (session.mode === 'subscription' && session.subscription) {
                    const subscription = await stripe.subscriptions.retrieve(session.subscription);
                    await syncSubscription(subscription);
                }
                break;
            }
            case 'customer.subscription.created':
            case 'customer.subscription.updated':
            case 'customer.subscription.deleted':
                await syncSubscription(event.data.object);
                break;
            case 'invoice.payment_failed': {
                // Renewal or invoice payment failed: re-sync so status becomes past_due/unpaid.
                const invoice = event.data.object;
                const subId = invoiceSubscriptionId(invoice);
                if (subId) await syncSubscription(await stripe.subscriptions.retrieve(subId));
                console.warn(`Stripe: payment failed for invoice ${invoice.id} (customer ${invoice.customer})`);
                break;
            }
            case 'invoice.paid': {
                const invoice = event.data.object;
                // Paid invoice can activate a self-serve invoice subscription.
                const paidSubId = invoiceSubscriptionId(invoice);
                if (paidSubId) {
                    const sub = await stripe.subscriptions.retrieve(paidSubId);
                    const company = await syncSubscription(sub);
                    // Each paid period starts a fresh credit allowance (unused credits expire).
                    if (company && ['subscription_create', 'subscription_cycle'].includes(invoice.billing_reason)) {
                        const key = planKeyFor(company);
                        if (ALL_PLANS[key].creditsRecurring) await credits.grantAllowance(company.id, key, company.currentPeriodEnd || null);
                    }
                }
                // New billing period: reset the AI counter.
                if (invoice.billing_reason === 'subscription_cycle') {
                    const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer.id;
                    await prisma.company.updateMany({ where: { stripeCustomerId: customerId }, data: { aiUsageCount: 0 } });
                }
                break;
            }
            default:
                break;
        }
        res.json({ received: true });
    } catch (error) {
        console.error(`Stripe webhook handler failed for ${event.type}:`, error);
        res.status(500).send('Webhook handler failed');
    }
};
