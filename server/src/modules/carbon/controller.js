const { PrismaClient } = require('@prisma/client');
const { Storage } = require('@google-cloud/storage');
const { calculate, SOURCE_TYPES, CalcError } = require('./calc');
const { ensureFactors, GWP } = require('./factors');
const { enabledFor } = require('./access');
const { buildGri305, GRI305_DISCLOSURE_ID } = require('./gri305');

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

// ---------- status ----------
exports.status = handle(async(req, res) => {
    if (req.user.role === 'SUPER_ADMIN') return res.json({ enabled: true });
    const company = await prisma.company.findUnique({ where: { id: companyIdOf(req) }, select: { plan: true, subscriptionStatus: true, trialEndsAt: true } });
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
    return data;
};

exports.listSites = handle(async(req, res) => {
    const sites = await prisma.carbonSite.findMany({ where: { companyId: companyIdOf(req) }, orderBy: { createdAt: 'asc' }, include: { _count: { select: { activities: true } } } });
    res.json(sites.map(({ _count, ...s }) => ({ ...s, activityCount: _count.activities })));
});

exports.createSite = handle(async(req, res) => {
    const data = siteInput({ country: 'TH', ...req.body });
    if (!data.name) throw bad('Site name is required.');
    res.status(201).json(await prisma.carbonSite.create({ data: { ...data, companyId: companyIdOf(req) } }));
});

exports.updateSite = handle(async(req, res) => {
    res.json(await prisma.carbonSite.update({ where: { id: req.params.siteId }, data: siteInput(req.body) }));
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
    const [acts, sites] = await Promise.all([
        prisma.carbonActivity.findMany({ where: { inventoryId: inv.id } }),
        prisma.carbonSite.findMany({ where: { companyId: inv.companyId }, orderBy: { createdAt: 'asc' } }),
    ]);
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
    res.json(await prisma.carbonInventory.update({ where: { id: inv.id }, data: inventoryInput(req.body) }));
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
    res.json(locked);
});

exports.unlockInventory = handle(async(req, res) => {
    const inv = await loadInventory(req.params.invId);
    if (inv.status !== 'locked') throw conflict('Inventory is not locked.');
    res.json(await prisma.carbonInventory.update({ where: { id: inv.id }, data: { status: 'draft', lockedAt: null, lockedById: null, lockedTotals: null } }));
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
    res.status(201).json(await prisma.carbonActivity.create({ data: { ...data, inventoryId: inv.id, companyId: inv.companyId, createdById: req.user.userId } }));
});

exports.updateActivity = handle(async(req, res) => {
    const act = await prisma.carbonActivity.findUnique({ where: { id: req.params.actId } });
    const inv = await loadInventory(act.inventoryId);
    assertDraft(inv);
    const data = await activityInput({ ...act, ...req.body }, inv);
    res.json(await prisma.carbonActivity.update({ where: { id: act.id }, data }));
});

exports.deleteActivity = handle(async(req, res) => {
    const act = await prisma.carbonActivity.findUnique({ where: { id: req.params.actId } });
    assertDraft(await loadInventory(act.inventoryId));
    await prisma.carbonActivity.delete({ where: { id: act.id } });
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
