const { PrismaClient } = require('@prisma/client');
const { ACTIVE_STATUSES } = require('../config/plans');

const prisma = new PrismaClient();

// Read-only mode for companies without an active subscription.
// GET/HEAD/OPTIONS always pass; writes (POST/PUT/PATCH/DELETE) return 402.
// Must run AFTER verifyToken. SUPER_ADMIN always passes.
// Disabled unless BILLING_ENFORCED=true, so deploying this doesn't lock out existing companies
// before plans are set up in Stripe.
exports.requireActiveSubscription = async(req, res, next) => {
    if (process.env.BILLING_ENFORCED !== 'true') return next();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (!req.user) return res.status(401).json({ error: 'Access denied. No token provided.' });
    if (req.user.role === 'SUPER_ADMIN') return next();
    if (!req.user.companyId) return res.status(403).json({ error: 'No company associated with this account.' });

    try {
        const company = await prisma.company.findUnique({
            where: { id: req.user.companyId },
            select: { subscriptionStatus: true },
        });

        if (company && ACTIVE_STATUSES.includes(company.subscriptionStatus)) return next();

        return res.status(402).json({
            code: 'SUBSCRIPTION_REQUIRED',
            error: 'Your company does not have an active subscription. The account is read-only until billing is set up.',
        });
    } catch (error) {
        console.error('Subscription check failed:', error);
        return res.status(500).json({ error: 'Failed to verify subscription.' });
    }
};
