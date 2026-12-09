const { PrismaClient } = require('@prisma/client');
const { hasAccess, isEnforced } = require('../utils/access');

const prisma = new PrismaClient();

// Read-only mode for companies without an active subscription.
// GET/HEAD/OPTIONS always pass; writes (POST/PUT/PATCH/DELETE) return 402.
// Must run AFTER verifyToken. SUPER_ADMIN always passes.
// Always enforced for self-serve companies; for companies RecyGlo created, only when BILLING_ENFORCED=true.
exports.requireActiveSubscription = async(req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (!req.user) return res.status(401).json({ error: 'Access denied. No token provided.' });
    if (req.user.role === 'SUPER_ADMIN') return next();
    if (!req.user.companyId) return res.status(403).json({ error: 'No company associated with this account.' });

    try {
        const company = await prisma.company.findUnique({
            where: { id: req.user.companyId },
            select: { subscriptionStatus: true, trialEndsAt: true, signupSource: true },
        });

        // Paid-up subscription or an unexpired free trial (or enforcement off for this company).
        if (!isEnforced(company) || hasAccess(company)) return next();

        return res.status(402).json({
            code: 'SUBSCRIPTION_REQUIRED',
            error: 'Your company does not have an active subscription or trial. The account is read-only until a plan is chosen.',
        });
    } catch (error) {
        console.error('Subscription check failed:', error);
        return res.status(500).json({ error: 'Failed to verify subscription.' });
    }
};
