// Credits engine. All numbers come from config/pricing.js.
//
// Balance model: one shared balance per company.
//  - Paid plans: each paid invoice sets the balance to the plan allowance for that billing period
//    (unused credits expire, no rollover). A lazy reset covers a missed webhook.
//  - Complimentary plans (launch offer): monthly allowance, granted lazily.
//  - Free: 1,000 credits once per organization.
const { PrismaClient } = require('@prisma/client');
const { PLANS, COSTS, outputCost } = require('../config/pricing');
const { planKeyFor } = require('../config/plans');
const { userOwnsReport, userOwnsSurvey } = require('../middleware/ownership');

const prisma = new PrismaClient();
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };

const record = (tx, companyId, delta, balanceAfter, kind, reason, extra = {}) =>
    tx.creditTransaction.create({ data: { companyId, delta, balanceAfter, kind, reason, ...extra } });

// Reset the balance to a plan allowance for a new period (expiring what's left).
const grantAllowance = async(companyId, planKey, periodEnd, reason) => prisma.$transaction(async(tx) => {
    const c = await tx.company.findUnique({ where: { id: companyId }, select: { creditBalance: true } });
    if (c.creditBalance > 0) await record(tx, companyId, -c.creditBalance, 0, 'expire', 'Unused credits expired (no rollover)');
    const allowance = PLANS[planKey].credits;
    await tx.company.update({ where: { id: companyId }, data: { creditBalance: allowance, creditPeriodEnd: periodEnd } });
    await record(tx, companyId, allowance, allowance, 'grant', reason || `${PLANS[planKey].name} monthly allowance`);
});

// Bring the company's credits up to date and return the current state.
const ensureCredits = async(companyId) => {
    let company = await prisma.company.findUnique({ where: { id: companyId } });
    if (!company) return null;
    const now = new Date();
    const planKey = planKeyFor(company, now);
    const plan = PLANS[planKey];
    const expired = !company.creditPeriodEnd || new Date(company.creditPeriodEnd) <= now;

    if (plan.creditsRecurring && expired) {
        // Paid: use the subscription period end if known; complimentary: one month (capped at the offer end).
        let end = company.currentPeriodEnd && new Date(company.currentPeriodEnd) > now ? new Date(company.currentPeriodEnd) : addMonths(now, 1);
        if (planKey === company.compPlanKey && company.compPlanUntil && end > new Date(company.compPlanUntil)) end = new Date(company.compPlanUntil);
        await grantAllowance(companyId, planKey, end, planKey === company.compPlanKey && company.subscriptionStatus !== 'active' ? `${plan.name} allowance (complimentary)` : undefined);
    } else if (!plan.creditsRecurring) {
        if (company.creditPeriodEnd && expired && company.creditBalance > 0) {
            // Left a paid/complimentary plan: those credits end with their period.
            await prisma.$transaction(async(tx) => {
                await record(tx, companyId, -company.creditBalance, 0, 'expire', 'Plan period ended: credits expired');
                await tx.company.update({ where: { id: companyId }, data: { creditBalance: 0, creditPeriodEnd: null } });
            });
        }
        if (!company.freeCreditsGrantedAt) {
            await prisma.$transaction(async(tx) => {
                const c = await tx.company.update({ where: { id: companyId }, data: { creditBalance: { increment: plan.credits }, freeCreditsGrantedAt: now } });
                await record(tx, companyId, plan.credits, c.creditBalance, 'grant', 'Free plan credits (one-time)');
            });
        }
    }
    company = await prisma.company.findUnique({ where: { id: companyId } });
    return { company, planKey, plan: PLANS[planKey], balance: company.creditBalance, periodEnd: company.creditPeriodEnd };
};

// Atomic debit: fails (returns null) if the balance is too low.
const debit = async(companyId, amount, reason, extra = {}) => prisma.$transaction(async(tx) => {
    const res = await tx.company.updateMany({ where: { id: companyId, creditBalance: { gte: amount } }, data: { creditBalance: { decrement: amount } } });
    if (!res.count) return null;
    const c = await tx.company.findUnique({ where: { id: companyId }, select: { creditBalance: true } });
    await record(tx, companyId, -amount, c.creditBalance, 'debit', reason, extra);
    return c.creditBalance;
});

const insufficient = (res, need, balance) => res.status(402).json({
    code: 'INSUFFICIENT_CREDITS', need, balance,
    error: `Not enough credits: this needs ${need} and you have ${balance}. Upgrade or wait for your next monthly allowance.`,
});

// Route middleware: charge `COSTS[costKey]` credits when the request succeeds (e.g. AI drafting).
const chargeOnSuccess = (costKey, reason) => async(req, res, next) => {
    if (!req.user || req.user.role === 'SUPER_ADMIN' || !req.user.companyId) return next();
    try {
        const state = await ensureCredits(req.user.companyId);
        const cost = COSTS[costKey];
        if (state.balance < cost) return insufficient(res, cost, state.balance);
        res.on('finish', () => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                debit(req.user.companyId, cost, reason, { actorId: req.user.userId, refType: 'ai', refId: req.params.id || null })
                    .catch((err) => console.error('Credit debit failed:', err.message));
            }
        });
        next();
    } catch (err) {
        next(err);
    }
};

// ---------- outputs: rows, version signature, price ----------
const FORMAT_KIND = {
    report: { pdf: 'report', pptx: 'report' },
    carbon_inventory: { pdf: 'report', xlsx: 'snapshot' },
    data_hub: { xlsx: 'snapshot', csv: 'snapshot' },
    survey: { xlsx: 'snapshot', csv: 'snapshot' },
};

const describeOutput = async(user, { refType, refId, format }) => {
    const kind = FORMAT_KIND[refType] && FORMAT_KIND[refType][format];
    if (!kind) return { status: 400, error: 'Unknown output type.' };
    const companyId = user.companyId;
    if (refType === 'report') {
        if (!(await userOwnsReport(user, refId))) return { status: 404, error: 'Report not found.' };
        const report = await prisma.report.findUnique({ where: { id: refId }, include: { responses: { select: { answer: true, isOmitted: true, updatedAt: true } } } });
        const rows = report.responses.reduce((n, r) => n + (r.isOmitted ? 1 : (r.answer || '').split('\n\n').filter((p) => p.trim()).length), 0);
        const latest = Math.max(new Date(report.updatedAt).getTime(), ...report.responses.map((r) => new Date(r.updatedAt).getTime()));
        return { kind, rows, signature: `${rows}:${latest}`, label: report.name };
    }
    if (refType === 'carbon_inventory') {
        const inv = await prisma.carbonInventory.findUnique({ where: { id: refId } });
        if (!inv || (user.role !== 'SUPER_ADMIN' && inv.companyId !== companyId)) return { status: 404, error: 'Inventory not found.' };
        const agg = await prisma.carbonActivity.aggregate({ where: { inventoryId: inv.id }, _count: true, _max: { updatedAt: true } });
        return { kind, rows: agg._count, signature: `${agg._count}:${agg._max.updatedAt ? new Date(agg._max.updatedAt).getTime() : 0}:${new Date(inv.updatedAt).getTime()}`, label: inv.name };
    }
    if (refType === 'data_hub') {
        const agg = await prisma.esgMetric.aggregate({ where: { companyId }, _count: true, _max: { createdAt: true } });
        return { kind, rows: agg._count, signature: `${agg._count}:${agg._max.createdAt ? new Date(agg._max.createdAt).getTime() : 0}`, label: 'ESG data export', refIdOverride: companyId };
    }
    if (refType === 'survey') {
        if (!(await userOwnsSurvey(user, refId))) return { status: 404, error: 'Survey not found.' };
        const agg = await prisma.recipientResponse.aggregate({ where: { recipient: { surveyId: refId } }, _count: true });
        const latest = await prisma.surveyRecipient.aggregate({ where: { surveyId: refId }, _max: { submittedAt: true }, _count: true });
        return { kind, rows: agg._count, signature: `${agg._count}:${latest._count}:${latest._max.submittedAt ? new Date(latest._max.submittedAt).getTime() : 0}`, label: 'Survey responses export' };
    }
    return { status: 400, error: 'Unknown output type.' };
};

// Price an output for this user (re-downloads of the same version are free).
const quoteOutput = async(user, input) => {
    const d = await describeOutput(user, input);
    if (d.error) return d;
    const refId = d.refIdOverride || input.refId;
    const state = await ensureCredits(user.companyId);
    const prior = await prisma.creditOutput.findFirst({ where: { companyId: user.companyId, refType: input.refType, refId, format: input.format, signature: d.signature } });
    if (prior) return { ...d, refId, cost: 0, redownload: true, balance: state.balance, planKey: state.planKey, allowed: true };
    const price = outputCost(d.kind, d.rows, state.planKey);
    if (price.error) return { ...d, refId, cost: null, balance: state.balance, planKey: state.planKey, allowed: false, reason: price.error, includedRows: price.includedRows };
    return { ...d, refId, ...price, balance: state.balance, planKey: state.planKey, allowed: state.balance >= price.cost, reason: state.balance >= price.cost ? null : 'insufficient' };
};

const chargeOutput = async(user, input) => {
    const q = await quoteOutput(user, input);
    if (q.error || !q.allowed) return q;
    if (q.cost === 0) return { ...q, charged: 0 };
    const balance = await debit(user.companyId, q.cost, `${q.kind === 'report' ? 'Report' : 'Snapshot'} (${input.format.toUpperCase()}): ${q.label}`, { actorId: user.userId, refType: input.refType, refId: q.refId, meta: { rows: q.rows, format: input.format } });
    if (balance == null) return { ...q, allowed: false, reason: 'insufficient' };
    await prisma.creditOutput.create({ data: { companyId: user.companyId, kind: q.kind, refType: input.refType, refId: q.refId, format: input.format, rows: q.rows, credits: q.cost, signature: q.signature, actorId: user.userId } });
    return { ...q, charged: q.cost, balance };
};

// Plan upgrade mid-period: top up by the difference in allowances (used credits stay used).
const topUpForUpgrade = async(companyId, fromKey, toKey) => {
    const diff = PLANS[toKey].credits - PLANS[fromKey].credits;
    if (diff <= 0) return;
    await prisma.$transaction(async(tx) => {
        const c = await tx.company.update({ where: { id: companyId }, data: { creditBalance: { increment: diff } } });
        await record(tx, companyId, diff, c.creditBalance, 'grant', `Upgrade to ${PLANS[toKey].name}: allowance top-up`);
    });
};

module.exports = { ensureCredits, grantAllowance, debit, chargeOnSuccess, quoteOutput, chargeOutput, topUpForUpgrade, insufficient };
