const { PrismaClient } = require('@prisma/client');
const { planKeyFor } = require('../../config/plans');

const prisma = new PrismaClient();

// Which plans include the carbon module: CARBON_PLANS="standard,pro" (plan keys, default) or "all".
// Uses the effective plan (paid subscription > complimentary plan > free).
const enabledFor = (company) => {
    if (!company) return { enabled: false, reason: 'no_company' };
    const setting = (process.env.CARBON_PLANS || 'standard,pro').trim().toLowerCase();
    if (setting === 'all') return { enabled: true };
    const plans = setting.split(',').map((p) => p.trim());
    return plans.includes(planKeyFor(company)) ? { enabled: true } : { enabled: false, reason: 'plan' };
};

// Blocks every carbon endpoint for companies whose plan doesn't include the module.
const requireCarbon = async(req, res, next) => {
    if (req.user.role === 'SUPER_ADMIN') return next();
    if (!req.user.companyId) return res.status(403).json({ error: 'No company associated with this account.' });
    const company = await prisma.company.findUnique({
        where: { id: req.user.companyId },
        select: { plan: true, subscriptionStatus: true, trialEndsAt: true, compPlanKey: true, compPlanUntil: true },
    });
    const { enabled } = enabledFor(company);
    if (!enabled) return res.status(403).json({ code: 'CARBON_NOT_IN_PLAN', error: 'The carbon footprint module is not included in your plan.' });
    req.carbonCompany = company;
    next();
};

const requireCompanyAdmin = (req, res, next) => {
    if (req.user.role === 'COMPANY_ADMIN' || req.user.role === 'SUPER_ADMIN') return next();
    res.status(403).json({ error: 'Only company admins can do this.' });
};

// router.param guards: the record must belong to the caller's company (404 otherwise).
const ownParam = (model, label) => async(req, res, next, id) => {
    try {
        const row = await prisma[model].findUnique({ where: { id }, select: { id: true, companyId: true } });
        if (!row || (req.user.role !== 'SUPER_ADMIN' && row.companyId !== req.user.companyId)) {
            return res.status(404).json({ error: `${label} not found` });
        }
        next();
    } catch (err) {
        next(err);
    }
};

module.exports = {
    enabledFor,
    requireCarbon,
    requireCompanyAdmin,
    ownSite: ownParam('carbonSite', 'Site'),
    ownInventory: ownParam('carbonInventory', 'Inventory'),
    ownActivity: ownParam('carbonActivity', 'Activity'),
    ownEntity: ownParam('carbonEntity', 'Entity'),
};
