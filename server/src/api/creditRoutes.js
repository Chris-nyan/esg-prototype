const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { verifyToken } = require('../middleware/authMiddleware');
const credits = require('../services/credits');
const { COSTS } = require('../config/pricing');

const router = express.Router();
const prisma = new PrismaClient();
router.use(verifyToken);

const companyOnly = (req, res, next) => (req.user.companyId ? next() : res.status(400).json({ error: 'No company for this account.' }));
router.use(companyOnly);

// GET /api/credits — plan, balance, allowance, limits, costs
router.get('/', async(req, res, next) => {
    try {
        const st = await credits.ensureCredits(req.user.companyId);
        res.json({ planKey: st.planKey, planName: st.plan.name, balance: st.balance, allowance: st.plan.credits, recurring: st.plan.creditsRecurring, periodEnd: st.periodEnd, limits: st.plan.limits, costs: COSTS });
    } catch (err) { next(err); }
});

// GET /api/credits/history — last 100 movements
router.get('/history', async(req, res, next) => {
    try {
        res.json(await prisma.creditTransaction.findMany({ where: { companyId: req.user.companyId }, orderBy: { createdAt: 'desc' }, take: 100 }));
    } catch (err) { next(err); }
});

const input = (b) => ({ refType: String(b.refType || ''), refId: b.refId ? String(b.refId) : '', format: String(b.format || '').toLowerCase() });

// POST /api/credits/quote { refType, refId, format } — price before downloading
router.post('/quote', async(req, res, next) => {
    try {
        const q = await credits.quoteOutput(req.user, input(req.body));
        if (q.error) return res.status(q.status || 400).json({ error: q.error });
        res.json(q);
    } catch (err) { next(err); }
});

// POST /api/credits/charge { refType, refId, format } — charge (or free re-download), then the client renders
router.post('/charge', async(req, res, next) => {
    try {
        const r = await credits.chargeOutput(req.user, input(req.body));
        if (r.error) return res.status(r.status || 400).json({ error: r.error });
        if (!r.allowed) {
            if (r.reason === 'insufficient') return credits.insufficient(res, r.cost, r.balance);
            return res.status(403).json({ code: 'OUTPUT_NOT_IN_PLAN', reason: r.reason, includedRows: r.includedRows, error: r.reason === 'rows_over_free_limit' ? `The Free plan includes up to ${r.includedRows} rows for this output. Upgrade to export larger outputs.` : 'This output is not included in your plan.' });
        }
        res.json(r);
    } catch (err) { next(err); }
});

module.exports = router;
