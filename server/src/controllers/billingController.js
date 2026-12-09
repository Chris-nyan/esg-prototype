const { PrismaClient } = require('@prisma/client');
const stripe = require('../config/stripe');
const { PLANS, ACTIVE_STATUSES, getPlanByPriceId } = require('../config/plans');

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
                aiUsageCount: true,
                aiUsageLimit: true,
            },
        });
        if (!company) return res.status(404).json({ error: 'Company not found.' });

        const { stripeCustomerId, ...rest } = company;
        res.json({
            ...rest,
            isActive: ACTIVE_STATUSES.includes(company.subscriptionStatus),
            hasBillingAccount: Boolean(stripeCustomerId),
            enforced: process.env.BILLING_ENFORCED === 'true',
            billingConfigured: Boolean(stripe),
            canManage: req.user.role === 'COMPANY_ADMIN',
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

        const customerId = await getOrCreateCustomer(company, req.user.email);

        const session = await stripe.checkout.sessions.create({
            mode: 'subscription',
            customer: customerId,
            line_items: [{ price: plan.priceId, quantity: 1 }],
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

        const customerId = await getOrCreateCustomer(company, billingEmail);
        await stripe.customers.update(customerId, { email: billingEmail });

        const subscription = await stripe.subscriptions.create({
            customer: customerId,
            items: [{ price: plan.priceId }],
            collection_method: 'send_invoice',
            days_until_due: daysUntilDue,
            metadata: { companyId: company.id, planKey: plan.key },
        });

        // Webhooks will also deliver this, but sync now so the admin sees it immediately.
        await syncSubscription(subscription);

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

    const data = {
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscription.id,
        subscriptionStatus: subscription.status,
        currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
        cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
    };
    if (plan) {
        data.plan = plan.name;
        data.aiUsageLimit = plan.aiUsageLimit;
    }

    await prisma.company.update({ where: { id: company.id }, data });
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
                // New billing period: reset the AI counter.
                const invoice = event.data.object;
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
