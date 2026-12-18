const { PrismaClient } = require('@prisma/client');
const { Storage } = require('@google-cloud/storage');
const { calculate, SOURCE_TYPES, CalcError } = require('./calc');
const { ensureFactors, GWP } = require('./factors');
const { enabledFor } = require('./access');
const { buildGri305, GRI305_DISCLOSURE_ID } = require('./gri305');
const { SITE_TYPES, SCOPE3_CATEGORIES, normalizeScreening } = require('./meta');
const { runChecks, estimateQuantity } = require('./quality');
const { limitsFor } = require('../../config/plans');
const assertLimit = async(companyId, model, limitKey, extra = 0) => {
    const company = await prisma.company.findUnique({ where: { id: companyId } });
    const max = limitsFor(company)[limitKey] - extra;
    const count = await prisma[model].count({ where: { companyId } });
    if (count >= max) {
        const err = new Error(limitKey === 'sites' ? `Your plan includes ${max} site(s). Upgrade to add more.` : `Your plan includes ${max + extra} entity/entities (including the company). Upgrade to add more.`);
        err.status = 403;
        throw err;
    }
};

const prisma = new PrismaClient();
const BOUNDARIES = ['operational_control', 'financial_control', 'equity_share'];

// Wrap handlers: CalcError/validation -> 4xx, everything else -> 500.
const handle = (fn) => async(req, res) => {
    try {
        await ensureFactors();
        await fn(req, res);
    } catch (err) {
        if (err.status) return res.status(err.status).json({ error: err.message });
        console.error('Carbon module error:', err);
        res.status(500).json({ error: 'Something went wrong.' });
    }
};
const bad = (msg) => Object.assign(new Error(msg), { status: 400 });
const conflict = (msg) => Object.assign(new Error(msg), { status: 409 });

const companyIdOf = (req) => req.user.companyId;

// Append-only change log (never blocks the main action if logging fails).
const logChange = async(req, inventoryId, action, summary, details) => {
    try {
        await prisma.carbonChangeLog.create({ data: { inventoryId, actorId: req.user.userId, actorEmail: req.user.email, action, summary: String(summary).slice(0, 500), details: details || undefined } });
    } catch (err) {
        console.error('Carbon change log failed:', err.message);
    }
};
const describe = (a) => `${a.sourceType}${a.itemKey && a.itemKey !== 'grid' ? `/${a.itemKey}` : ''} ${a.quantity} ${a.unit}, month ${a.month}`;

// ---------- meta (site types, Scope 3 categories) ----------
exports.meta = (req, res) => res.json({ siteTypes: SITE_TYPES, scope3Categories: SCOPE3_CATEGORIES });

// ---------- entities ----------
exports.listEntities = handle(async(req, res) => {
    const rows = await prisma.carbonEntity.findMany({ where: { companyId: companyIdOf(req) }, orderBy: { createdAt: 'asc' }, include: { _count: { select: { sites: true } } } });
    res.json(rows.map(({ _count, ...e }) => ({ ...e, siteCount: _count.sites })));
});
const entityInput = (b) => {
    const data = {};
    if (b.name !== undefined) { if (!String(b.name).trim()) throw bad('Entity name is required.'); data.name = String(b.name).trim().slice(0, 160); }
    if (b.ownershipPct !== undefined) {
        const v = Number(b.ownershipPct);
        if (!Number.isFinite(v) || v < 0 || v > 100) throw bad('Ownership must be between 0 and 100%.');
        data.ownershipPct = v;
    }
    return data;
};
exports.createEntity = handle(async(req, res) => {
    const data = entityInput({ ownershipPct: 100, ...req.body });
    if (!data.name) throw bad('Entity name is required.');
    await assertLimit(companyIdOf(req), 'carbonEntity', 'entities', 1); // the company itself counts as one entity
    res.status(201).json(await prisma.carbonEntity.create({ data: { ...data, companyId: companyIdOf(req) } }));
});
exports.updateEntity = handle(async(req, res) => {
    res.json(await prisma.carbonEntity.update({ where: { id: req.params.entityId }, data: entityInput(req.body) }));
});
exports.deleteEntity = handle(async(req, res) => {
    await prisma.carbonEntity.delete({ where: { id: req.params.entityId } }); // sites keep existing, entity cleared
    res.json({ ok: true });
});
const assertOwnEntity = async(req, entityId) => {
    if (!entityId) return;
    const e = await prisma.carbonEntity.findUnique({ where: { id: entityId } });
    if (!e || e.companyId !== companyIdOf(req)) throw bad('Choose one of your entities.');
};

// ---------- status ----------
exports.status = handle(async(req, res) => {
    if (req.user.role === 'SUPER_ADMIN') return res.json({ enabled: true });
    const company = await prisma.company.findUnique({ where: { id: companyIdOf(req) }, select: { plan: true, subscriptionStatus: true, trialEndsAt: true, compPlanKey: true, compPlanUntil: true } });
    const [sites, inventories] = await Promise.all([
        prisma.carbonSite.count({ where: { companyId: companyIdOf(req) } }),
        prisma.carbonInventory.count({ where: { companyId: companyIdOf(req) } }),
    ]);
    res.json({ ...enabledFor(company), sites, inventories, canManage: req.user.role === 'COMPANY_ADMIN' });
});

// ---------- factors ----------
exports.listFactors = handle(async(req, res) => {
    const factors = await prisma.carbonFactor.findMany({ where: { isActive: true }, orderBy: [{ kind: 'asc' }, { key: 'asc' }] });
    res.json(factors.map((f) => ({ id: f.id, key: f.key, kind: f.kind, region: f.region, version: f.version, label: f.data.label, units: f.data.units, source: f.source, needsReview: f.needsReview })));
});

// ---------- sites ----------
const siteInput = (body) => {
    const data = {};
    if (body.name !== undefined) {
        if (!String(body.name).trim()) throw bad('Site name is required.');
        data.name = String(body.name).trim().slice(0, 160);
    }
    if (body.country !== undefined) data.country = String(body.country || 'TH').trim().toUpperCase().slice(0, 2);
    if (body.address !== undefined) data.address = body.address ? String(body.address).slice(0, 300) : null;
    if (body.gridFactor !== undefined) {
        if (body.gridFactor === null || body.gridFactor === '') data.gridFactor = null;
        else {
            const v = Number(body.gridFactor);
            if (!Number.isFinite(v) || v < 0 || v > 3) throw bad('Grid factor must be between 0 and 3 kg CO2e/kWh.');
            data.gridFactor = v;
        }
    }
    if (body.gridFactorSource !== undefined) data.gridFactorSource = body.gridFactorSource ? String(body.gridFactorSource).slice(0, 300) : null;
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (body.siteType !== undefined) {
        if (!SITE_TYPES[body.siteType]) throw bad('Unknown site type.');
        data.siteType = body.siteType;
    }
    if (body.entityId !== undefined) data.entityId = body.entityId || null;
    return data;
};

exports.listSites = handle(async(req, res) => {
    const sites = await prisma.carbonSite.findMany({ where: { companyId: companyIdOf(req) }, orderBy: { createdAt: 'asc' }, include: { _count: { select: { activities: true } }, entity: { select: { name: true, ownershipPct: true } } } });
    res.json(sites.map(({ _count, ...s }) => ({ ...s, activityCount: _count.activities })));
});

exports.createSite = handle(async(req, res) => {
    const data = siteInput({ country: 'TH', ...req.body });
    if (!data.name) throw bad('Site name is required.');
    await assertOwnEntity(req, data.entityId);
    await assertLimit(companyIdOf(req), 'carbonSite', 'sites');
    res.status(201).json(await prisma.carbonSite.create({ data: { ...data, companyId: companyIdOf(req) } }));
});

exports.updateSite = handle(async(req, res) => {
    const data = siteInput(req.body);
    await assertOwnEntity(req, data.entityId);
    res.json(await prisma.carbonSite.update({ where: { id: req.params.siteId }, data }));
});

exports.deleteSite = handle(async(req, res) => {
    const used = await prisma.carbonActivity.count({ where: { siteId: req.params.siteId } });
    if (used) throw conflict('This site has activity data. Deactivate it instead of deleting.');
    await prisma.carbonSite.delete({ where: { id: req.params.siteId } });
    res.json({ ok: true });
});

// ---------- inventories ----------
const inventoryInput = (body) => {
    const data = {};
    if (body.name !== undefined) data.name = String(body.name).trim().slice(0, 160);
    if (body.year !== undefined) {
        const y = Number(body.year);
        if (!Number.isInteger(y) || y < 2000 || y > 2100) throw bad('Reporting year must be between 2000 and 2100.');
        data.periodStart = new Date(Date.UTC(y, 0, 1));
        data.periodEnd = new Date(Date.UTC(y, 11, 31));
    }
    if (body.baseYear !== undefined) {
        if (body.baseYear === null || body.baseYear === '') data.baseYear = null;
        else {
            const b = Number(body.baseYear);
            if (!Number.isInteger(b) || b < 1990 || b > 2100) throw bad('Base year must be a year.');
            data.baseYear = b;
        }
    }
    if (body.baseYearNote !== undefined) data.baseYearNote = body.baseYearNote ? String(body.baseYearNote).slice(0, 2000) : null;
    if (body.boundary !== undefined) {
        if (!BOUNDARIES.includes(body.boundary)) throw bad('Unknown consolidation approach.');
        data.boundary = body.boundary;
    }
    if (body.verification !== undefined) data.verification = body.verification ? String(body.verification).slice(0, 500) : null;
    if (body.intensityLabel !== undefined) data.intensityLabel = body.intensityLabel ? String(body.intensityLabel).slice(0, 120) : null;
    if (body.intensityValue !== undefined) {
        if (body.intensityValue === null || body.intensityValue === '') data.intensityValue = null;
        else {
            const v = Number(body.intensityValue);
            if (!Number.isFinite(v) || v <= 0) throw bad('Intensity denominator must be a positive number.');
            data.intensityValue = v;
        }
    }
    return data;
};

const loadInventory = async(id) => prisma.carbonInventory.findUnique({ where: { id } });
const assertDraft = (inv) => { if (inv.status === 'locked') throw conflict('This inventory is locked. Unlock it to make changes.'); };

// Totals, breakdowns, completeness grid and the factors used.
const summarize = async(inv) => {
    const [rawActs, sites] = await Promise.all([
        prisma.carbonActivity.findMany({ where: { inventoryId: inv.id } }),
        prisma.carbonSite.findMany({ where: { companyId: inv.companyId }, orderBy: { createdAt: 'asc' }, include: { entity: true } }),
    ]);
    // Equity-share approach: count each site's emissions in proportion to the owning entity's share.
    // Control approaches count 100% of controlled sites (records are always stored at 100%).
    const equity = inv.boundary === 'equity_share';
    const weight = Object.fromEntries(sites.map((s) => [s.id, equity && s.entity ? s.entity.ownershipPct / 100 : 1]));
    const acts = rawActs.map((a) => {
        const w = weight[a.siteId] ?? 1;
        return w === 1 ? a : { ...a, co2eKg: a.co2eKg * w, co2Kg: a.co2Kg * w, ch4Kg: a.ch4Kg * w, n2oKg: a.n2oKg * w, hfcCo2eKg: a.hfcCo2eKg * w };
    });
    const sum = (rows) => rows.reduce((a, r) => a + r.co2eKg, 0);
    const byScope = { 1: sum(acts.filter((a) => a.scope === 1)), 2: sum(acts.filter((a) => a.scope === 2)) };
    const group = (keyFn, labelFn) => {
        const m = new Map();
        acts.forEach((a) => { const k = keyFn(a); m.set(k, (m.get(k) || 0) + a.co2eKg); });
        return [...m.entries()].map(([k, kg]) => ({ key: k, label: labelFn ? labelFn(k) : k, kg })).sort((x, y) => y.kg - x.kg);
    };
    const siteName = Object.fromEntries(sites.map((s) => [s.id, s.name]));
    const months = Array.from({ length: 12 }, (_, i) => {
        const m = acts.filter((a) => a.month === i + 1);
        return { month: i + 1, scope1Kg: sum(m.filter((a) => a.scope === 1)), scope2Kg: sum(m.filter((a) => a.scope === 2)) };
    });
    // Completeness: which site × month cells have any data (electricity is the usual minimum).
    const completeness = sites.filter((s) => s.isActive || acts.some((a) => a.siteId === s.id)).map((s) => ({
        siteId: s.id,
        siteName: s.name,
        months: Array.from({ length: 12 }, (_, i) => {
            const cell = acts.filter((a) => a.siteId === s.id && a.month === i + 1);
            return { month: i + 1, count: cell.length, hasElectricity: cell.some((a) => a.sourceType === 'electricity') };
        }),
    }));
    const factorMap = new Map();
    acts.forEach((a) => {
        const c = a.calc || {};
        const key = c.factorId || `site:${a.siteId}`;
        if (!factorMap.has(key)) {
            factorMap.set(key, c.factorId
                ? { key: c.factorKey, region: c.factorRegion, version: c.factorVersion, source: c.factorSource, needsReview: Boolean(c.needsReview) }
                : { key: 'grid', region: 'site', version: '-', source: `Site-specific grid factor (${siteName[a.siteId] || 'site'}): ${c.siteFactorSource || 'source not stated'}`, needsReview: false });
        }
    });
    const totalKg = byScope[1] + byScope[2];
    return {
        totalKg,
        byScope,
        bySource: group((a) => a.sourceType),
        byItem: group((a) => `${a.sourceType}:${a.itemKey}`),
        bySite: group((a) => a.siteId, (k) => siteName[k] || 'Unknown site'),
        byGas: {
            co2Kg: acts.reduce((x, a) => x + a.co2Kg + (a.calc && a.calc.gridCo2eKg ? 0 : 0), 0),
            ch4Kg: acts.reduce((x, a) => x + a.ch4Kg, 0),
            n2oKg: acts.reduce((x, a) => x + a.n2oKg, 0),
            hfcCo2eKg: acts.reduce((x, a) => x + a.hfcCo2eKg, 0),
        },
        months,
        completeness,
        intensity: inv.intensityValue ? { label: inv.intensityLabel, value: inv.intensityValue, tPerUnit: totalKg / 1000 / inv.intensityValue } : null,
        activityCount: acts.length,
        measuredCount: acts.filter((a) => a.dataQuality === 'measured').length,
        siteCount: new Set(acts.map((a) => a.siteId)).size,
        hasFugitive: acts.some((a) => a.sourceType === 'refrigerant' && a.itemKey !== 'SF6'),
        hasSF6: acts.some((a) => a.itemKey === 'SF6'),
        factorsUsed: [...factorMap.values()],
        consolidation: { approach: inv.boundary, equityAdjusted: equity && sites.some((s) => s.entity && s.entity.ownershipPct !== 100) },
        estimatedCount: acts.filter((a) => a.dataQuality === 'estimated').length,
        needsReview: [...factorMap.values()].some((f) => f.needsReview),
    };
};

exports.listInventories = handle(async(req, res) => {
    const invs = await prisma.carbonInventory.findMany({ where: { companyId: companyIdOf(req) }, orderBy: { periodStart: 'desc' } });
    const totals = await prisma.carbonActivity.groupBy({ by: ['inventoryId', 'scope'], where: { companyId: companyIdOf(req) }, _sum: { co2eKg: true }, _count: true });
    res.json(invs.map((inv) => {
        const rows = totals.filter((t) => t.inventoryId === inv.id);
        const s = (sc) => rows.filter((r) => r.scope === sc).reduce((a, r) => a + (r._sum.co2eKg || 0), 0);
        return { ...inv, year: new Date(inv.periodStart).getUTCFullYear(), scope1Kg: s(1), scope2Kg: s(2), activityCount: rows.reduce((a, r) => a + r._count, 0) };
    }));
});

exports.createInventory = handle(async(req, res) => {
    const data = inventoryInput({ boundary: 'operational_control', ...req.body });
    if (!data.periodStart) throw bad('Reporting year is required.');
    const year = data.periodStart.getUTCFullYear();
    const exists = await prisma.carbonInventory.findFirst({ where: { companyId: companyIdOf(req), periodStart: data.periodStart } });
    if (exists) throw conflict(`An inventory for ${year} already exists.`);
    const inv = await prisma.carbonInventory.create({
        data: { name: data.name || `GHG inventory ${year}`, gwpSet: 'AR5', ...data, companyId: companyIdOf(req), createdById: req.user.userId },
    });
    res.status(201).json(inv);
});

exports.getInventory = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    res.json({ ...inv, year: new Date(inv.periodStart).getUTCFullYear(), summary: await summarize(inv) });
});

exports.updateInventory = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    assertDraft(inv);
    const data = inventoryInput(req.body);
    const updated = await prisma.carbonInventory.update({ where: { id: inv.id }, data });
    const changed = Object.keys(data).filter((k) => JSON.stringify(data[k]) !== JSON.stringify(inv[k]));
    if (changed.length) await logChange(req, inv.id, 'settings', `Settings changed: ${changed.join(', ')}`, { before: Object.fromEntries(changed.map((k) => [k, inv[k]])), after: Object.fromEntries(changed.map((k) => [k, data[k]])) });
    res.json(updated);
});

exports.deleteInventory = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    assertDraft(inv);
    await prisma.carbonInventory.delete({ where: { id: inv.id } });
    res.json({ ok: true });
});

exports.lockInventory = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    assertDraft(inv);
    const summary = await summarize(inv);
    if (!summary.activityCount) throw bad('Add activity data before locking the inventory.');
    const locked = await prisma.carbonInventory.update({
        where: { id: inv.id },
        data: { status: 'locked', lockedAt: new Date(), lockedById: req.user.userId, lockedTotals: { totalKg: summary.totalKg, byScope: summary.byScope, factorsUsed: summary.factorsUsed } },
    });
    await logChange(req, inv.id, 'lock', `Inventory locked at ${(summary.totalKg / 1000).toFixed(2)} tCO2e`, { totalKg: summary.totalKg, byScope: summary.byScope });
    res.json(locked);
});

exports.unlockInventory = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    if (inv.status !== 'locked') throw conflict('Inventory is not locked.');
    const reason = String((req.body && req.body.reason) || '').trim();
    if (reason.length < 3) throw bad('Please give a reason for unlocking.');
    const updated = await prisma.carbonInventory.update({ where: { id: inv.id }, data: { status: 'draft', lockedAt: null, lockedById: null, lockedTotals: null } });
    await logChange(req, inv.id, 'unlock', `Unlocked: ${reason.slice(0, 300)}`, { reason, previousTotals: inv.lockedTotals });
    res.json(updated);
});

// ---------- activities ----------
const activityInput = async(body, inv) => {
    const sourceType = String(body.sourceType || '');
    if (!SOURCE_TYPES[sourceType]) throw bad('Choose a source type.');
    const month = Number(body.month);
    if (!Number.isInteger(month) || month < 1 || month > 12) throw bad('Month must be 1-12.');
    const site = await prisma.carbonSite.findUnique({ where: { id: String(body.siteId || '') } });
    if (!site || site.companyId !== inv.companyId) throw bad('Choose one of your sites.');
    const itemKey = sourceType === 'electricity' ? 'grid' : String(body.itemKey || '');
    const kind = SOURCE_TYPES[sourceType].kind;
    let factor = null;
    if (kind === 'grid') {
        factor = await prisma.carbonFactor.findFirst({ where: { key: 'grid', region: site.country, isActive: true }, orderBy: { version: 'desc' } });
    } else {
        factor = await prisma.carbonFactor.findFirst({ where: { key: itemKey, kind, isActive: true }, orderBy: { version: 'desc' } });
        if (!factor) throw bad('Unknown fuel or gas.');
    }
    if (factor && !factor.data.units.includes(body.unit)) throw bad(`Unit must be one of: ${factor.data.units.join(', ')}.`);
    const quantity = Number(body.quantity);
    const result = calculate({ activity: { sourceType, itemKey, quantity, unit: body.unit }, factor, site, gwpSet: inv.gwpSet });
    return {
        siteId: site.id,
        month,
        sourceType,
        itemKey,
        quantity,
        unit: body.unit,
        dataQuality: body.dataQuality === 'estimated' ? 'estimated' : 'measured',
        origin: body.origin === 'ai' ? 'ai' : 'manual',
        evidenceUrl: body.evidenceUrl ? String(body.evidenceUrl).slice(0, 1000) : null,
        note: body.note ? String(body.note).slice(0, 2000) : null,
        ...result,
    };
};

exports.listActivities = handle(async(req, res) => {
    const acts = await prisma.carbonActivity.findMany({ where: { inventoryId: req.params.invId }, orderBy: [{ month: 'asc' }, { createdAt: 'asc' }] });
    res.json(acts);
});

exports.createActivity = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    assertDraft(inv);
    const data = await activityInput(req.body, inv);
    const created = await prisma.carbonActivity.create({ data: { ...data, inventoryId: inv.id, companyId: inv.companyId, createdById: req.user.userId } });
    await logChange(req, inv.id, 'activity_create', `Added ${describe(created)}`, { activityId: created.id });
    res.status(201).json(created);
});

exports.updateActivity = handle(async(req, res) => {
    const act = await prisma.carbonActivity.findUnique({ where: { id: req.params.actId } });
    const inv = await loadInventory(act.inventoryId);
    assertDraft(inv);
    const data = await activityInput({ ...act, ...req.body }, inv);
    const updated = await prisma.carbonActivity.update({ where: { id: act.id }, data });
    await logChange(req, inv.id, 'activity_update', `Changed ${describe(act)} → ${describe(updated)}`, { activityId: act.id, before: { quantity: act.quantity, unit: act.unit, month: act.month, itemKey: act.itemKey, siteId: act.siteId }, after: { quantity: updated.quantity, unit: updated.unit, month: updated.month, itemKey: updated.itemKey, siteId: updated.siteId } });
    res.json(updated);
});

exports.deleteActivity = handle(async(req, res) => {
    const act = await prisma.carbonActivity.findUnique({ where: { id: req.params.actId } });
    assertDraft(await loadInventory(act.inventoryId));
    await prisma.carbonActivity.delete({ where: { id: act.id } });
    await logChange(req, act.inventoryId, 'activity_delete', `Deleted ${describe(act)}`, { activity: { siteId: act.siteId, month: act.month, sourceType: act.sourceType, itemKey: act.itemKey, quantity: act.quantity, unit: act.unit } });
    res.json({ ok: true });
});

// Re-run every activity with the current factors (draft only), e.g. after a factor update.
exports.recalculate = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    assertDraft(inv);
    const acts = await prisma.carbonActivity.findMany({ where: { inventoryId: inv.id } });
    const failed = [];
    for (const a of acts) {
        try {
            const data = await activityInput(a, inv);
            await prisma.carbonActivity.update({ where: { id: a.id }, data });
        } catch (err) {
            failed.push({ id: a.id, error: err.message });
        }
    }
    res.json({ recalculated: acts.length - failed.length, failed });
});

// ---------- screening ----------
exports.saveScreening = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    assertDraft(inv);
    const sites = await prisma.carbonSite.findMany({ where: { companyId: inv.companyId }, select: { id: true } });
    const screening = normalizeScreening(req.body, new Set(sites.map((s) => s.id)));
    const updated = await prisma.carbonInventory.update({ where: { id: inv.id }, data: { screening } });
    const relevant = Object.entries(screening.scope3).filter(([, v]) => v.relevant).map(([k]) => k);
    await logChange(req, inv.id, 'screening', `Screening saved: ${Object.keys(screening.sites).length} site(s); Scope 3 relevant: ${relevant.join(', ') || 'none'}`, { screening });
    res.json(updated);
});

// ---------- quality checks ----------
const loadForChecks = async(inv) => Promise.all([
    prisma.carbonActivity.findMany({ where: { inventoryId: inv.id } }),
    prisma.carbonSite.findMany({ where: { companyId: inv.companyId }, orderBy: { createdAt: 'asc' } }),
]);
exports.checks = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    const [acts, sites] = await loadForChecks(inv);
    res.json(runChecks({ inv, acts, sites }));
});

// POST { siteId, sourceType, itemKey, unit, month } — add an estimated record for a missing month.
exports.gapFill = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    assertDraft(inv);
    const { siteId, sourceType, itemKey, unit } = req.body;
    const month = Number(req.body.month);
    const [acts] = await loadForChecks(inv);
    if (acts.some((a) => a.siteId === siteId && a.sourceType === sourceType && a.month === month)) throw conflict('That month already has data.');
    const est = estimateQuantity(acts, { siteId, sourceType, itemKey, unit });
    if (!est) throw bad('At least 3 months of data are needed to estimate.');
    const data = await activityInput({ siteId, month, sourceType, itemKey, unit, quantity: est.quantity, dataQuality: 'estimated', note: `Estimated: median of ${est.basedOnMonths} month(s) of recorded data` }, inv);
    const created = await prisma.carbonActivity.create({ data: { ...data, origin: 'gap_fill', inventoryId: inv.id, companyId: inv.companyId, createdById: req.user.userId } });
    await logChange(req, inv.id, 'gap_fill', `Estimated ${describe(created)} (median of ${est.basedOnMonths} months)`, { activityId: created.id });
    res.status(201).json(created);
});

// ---------- Excel / CSV import (all-or-nothing) ----------
const MONTHS = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
    'ม.ค.': 1, 'ก.พ.': 2, 'มี.ค.': 3, 'เม.ย.': 4, 'พ.ค.': 5, 'มิ.ย.': 6, 'ก.ค.': 7, 'ส.ค.': 8, 'ก.ย.': 9, 'ต.ค.': 10, 'พ.ย.': 11, 'ธ.ค.': 12,
};
const parseMonth = (v) => {
    if (v == null || v === '') return NaN;
    if (typeof v === 'number') return v;
    const t = String(v).trim().toLowerCase();
    if (/^\d{1,2}$/.test(t)) return Number(t);
    const iso = t.match(/^\d{4}-(\d{1,2})/);
    if (iso) return Number(iso[1]);
    return MONTHS[t.slice(0, 3)] || MONTHS[String(v).trim()] || NaN;
};
exports.importActivities = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    assertDraft(inv);
    const rows = Array.isArray(req.body.rows) ? req.body.rows : [];
    if (!rows.length) throw bad('The file has no data rows.');
    if (rows.length > 2000) throw bad('Import up to 2,000 rows at a time.');
    const sites = await prisma.carbonSite.findMany({ where: { companyId: inv.companyId } });
    const byName = new Map(sites.map((s) => [s.name.trim().toLowerCase(), s.id]));
    const prepared = [];
    const errors = [];
    for (let i = 0; i < rows.length; i += 1) {
        const r = rows[i] || {};
        try {
            const siteId = byName.get(String(r.site || '').trim().toLowerCase());
            if (!siteId) throw bad(`Unknown site "${r.site || ''}". Use a site name exactly as in Sites.`);
            const month = parseMonth(r.month);
            const data = await activityInput({
                siteId, month, sourceType: String(r.sourceType || '').trim(), itemKey: String(r.itemKey || '').trim(),
                quantity: typeof r.quantity === 'string' ? Number(r.quantity.replace(/,/g, '')) : r.quantity,
                unit: String(r.unit || '').trim(), dataQuality: String(r.dataQuality || '').toLowerCase().startsWith('est') ? 'estimated' : 'measured', note: r.note,
            }, inv);
            if (!Number.isFinite(data.quantity)) throw bad('Quantity must be a number.');
            prepared.push(data);
        } catch (err) {
            if (!err.status) throw err;
            errors.push({ row: i + 2, error: err.message }); // +2: header row + 1-based
        }
    }
    if (errors.length) return res.status(400).json({ error: `${errors.length} row(s) need fixing. Nothing was imported.`, errors });
    await prisma.$transaction(prepared.map((d) => prisma.carbonActivity.create({ data: { ...d, origin: 'import', inventoryId: inv.id, companyId: inv.companyId, createdById: req.user.userId } })));
    await logChange(req, inv.id, 'import', `Imported ${prepared.length} record(s) from a file`, { count: prepared.length });
    res.status(201).json({ imported: prepared.length });
});

// ---------- change log ----------
exports.changes = handle(async(req, res) => {
    res.json(await prisma.carbonChangeLog.findMany({ where: { inventoryId: req.params.invId }, orderBy: { createdAt: 'desc' }, take: 500 }));
});

// ---------- GRI 305 (for the report wizard; client merges into the report's existing answers) ----------
exports.gri305 = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    if (inv.status !== 'locked') throw conflict('Lock the inventory before sending it to a report.');
    const summary = await summarize(inv);
    let baseYear = null;
    if (inv.baseYear) {
        const baseInv = await prisma.carbonInventory.findFirst({ where: { companyId: inv.companyId, periodStart: new Date(Date.UTC(inv.baseYear, 0, 1)), status: 'locked' } });
        if (baseInv) {
            const bs = await summarize(baseInv);
            baseYear = { scope1Kg: bs.byScope[1], scope2Kg: bs.byScope[2] };
        }
    }
    res.json({ disclosureId: GRI305_DISCLOSURE_ID, answers: buildGri305({ inv, summary, baseYear }), needsReview: summary.needsReview });
});

// ---------- evidence upload (signed URL into this company's carbon folder) ----------
const BUCKET = 'esg-report-uploads-2026';
let bucket;
exports.evidenceUploadUrl = handle(async(req, res) => {
    const types = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
    const ext = types[req.query.fileType];
    if (!ext) throw bad('Evidence must be a PDF or an image.');
    if (!bucket) bucket = new Storage({ keyFilename: 'gcp-key.json' }).bucket(BUCKET);
    const file = bucket.file(`carbon/${companyIdOf(req)}/${Date.now()}.${ext}`);
    const [uploadUrl] = await file.getSignedUrl({ version: 'v4', action: 'write', expires: Date.now() + 10 * 60 * 1000, contentType: req.query.fileType });
    res.json({ uploadUrl, publicUrl: `https://storage.googleapis.com/${BUCKET}/${file.name}` });
});

exports._summarize = summarize; // for tests
exports.GWP = GWP;
exports.CalcError = CalcError;
