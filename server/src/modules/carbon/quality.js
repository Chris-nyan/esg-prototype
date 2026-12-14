// Data-quality checks for an inventory: completeness against the screening, outliers,
// duplicates, unscreened data, estimate share and factors awaiting review.

const median = (xs) => {
    const s = [...xs].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Group key for "the same stream of data": site + source type + fuel/gas.
const streamKey = (a) => `${a.siteId}|${a.sourceType}|${a.itemKey}`;

const runChecks = ({ inv, acts, sites }) => {
    const issues = [];
    const screening = (inv.screening && inv.screening.sites) || {};
    const activeSites = sites.filter((s) => s.isActive || acts.some((a) => a.siteId === s.id));
    const siteName = Object.fromEntries(sites.map((s) => [s.id, s.name]));

    // 1) Completeness: every screened site × source type should have data each month.
    let expected = 0;
    let filled = 0;
    for (const site of activeSites) {
        const types = screening[site.id] || [];
        for (const type of types) {
            const rows = acts.filter((a) => a.siteId === site.id && a.sourceType === type);
            const months = new Set(rows.map((a) => a.month));
            for (let m = 1; m <= 12; m += 1) {
                expected += 1;
                if (months.has(m)) { filled += 1; continue; }
                // Can we estimate it? Use the most common item+unit of this stream with ≥3 months of data.
                const byItem = {};
                rows.forEach((a) => { const k = `${a.itemKey}|${a.unit}`; byItem[k] = byItem[k] || new Set(); byItem[k].add(a.month); });
                const best = Object.entries(byItem).sort((x, y) => y[1].size - x[1].size)[0];
                const canEstimate = Boolean(best && best[1].size >= 3);
                issues.push({
                    type: 'missing', severity: 'warning', siteId: site.id, siteName: site.name, sourceType: type, month: m,
                    ...(canEstimate ? { estimate: { itemKey: best[0].split('|')[0], unit: best[0].split('|')[1] } } : {}),
                });
            }
        }
    }

    // 2) Outliers: a month more than 3x (or under 1/3 of) the median of its stream.
    const streams = {};
    acts.forEach((a) => { (streams[streamKey(a)] = streams[streamKey(a)] || []).push(a); });
    for (const rows of Object.values(streams)) {
        if (rows.length < 3) continue;
        const med = median(rows.map((a) => a.co2eKg));
        if (med <= 0) continue;
        rows.forEach((a) => {
            const ratio = a.co2eKg / med;
            if (ratio > 3 || ratio < 1 / 3) {
                issues.push({ type: 'outlier', severity: 'warning', activityId: a.id, siteId: a.siteId, siteName: siteName[a.siteId], sourceType: a.sourceType, itemKey: a.itemKey, month: a.month, ratio: Math.round(ratio * 10) / 10 });
            }
        });
    }

    // 3) Duplicates: same site, month, source, item, quantity and unit.
    const seen = new Map();
    acts.forEach((a) => {
        const k = `${streamKey(a)}|${a.month}|${a.quantity}|${a.unit}`;
        if (seen.has(k)) issues.push({ type: 'duplicate', severity: 'error', activityId: a.id, duplicateOf: seen.get(k), siteId: a.siteId, siteName: siteName[a.siteId], sourceType: a.sourceType, itemKey: a.itemKey, month: a.month });
        else seen.set(k, a.id);
    });

    // 4) Data for a source that wasn't screened in (screening may be incomplete).
    const flagged = new Set();
    acts.forEach((a) => {
        const k = `${a.siteId}|${a.sourceType}`;
        if (flagged.has(k)) return;
        if (!(screening[a.siteId] || []).includes(a.sourceType)) {
            flagged.add(k);
            issues.push({ type: 'not_screened', severity: 'info', siteId: a.siteId, siteName: siteName[a.siteId], sourceType: a.sourceType });
        }
    });

    // 5) High share of estimated data.
    const estimatedKg = acts.filter((a) => a.dataQuality === 'estimated').reduce((x, a) => x + a.co2eKg, 0);
    const totalKg = acts.reduce((x, a) => x + a.co2eKg, 0);
    const estimatedPct = totalKg ? Math.round((estimatedKg / totalKg) * 100) : 0;
    if (estimatedPct > 20) issues.push({ type: 'estimates', severity: 'info', pct: estimatedPct });

    // 6) Factors awaiting expert review.
    const review = [...new Set(acts.filter((a) => a.calc && a.calc.needsReview).map((a) => `${a.calc.factorKey}${a.calc.factorRegion && a.calc.factorRegion !== 'GLOBAL' ? ` (${a.calc.factorRegion})` : ''}`))];
    if (review.length) issues.push({ type: 'factor_review', severity: 'info', factors: review });

    // 7) Screening not done yet.
    if (!Object.keys(screening).length) issues.unshift({ type: 'no_screening', severity: 'warning' });

    const counts = issues.reduce((c, i) => ({ ...c, [i.severity]: (c[i.severity] || 0) + 1 }), {});
    return {
        completenessPct: expected ? Math.round((filled / expected) * 100) : 0,
        expectedCells: expected,
        filledCells: filled,
        estimatedPct,
        counts,
        issues,
    };
};

// Estimated quantity for a missing month: MEDIAN of that stream's monthly totals (same item and unit),
// so one unusual month or a duplicate doesn't distort the estimate.
const estimateQuantity = (acts, { siteId, sourceType, itemKey, unit }) => {
    const rows = acts.filter((a) => a.siteId === siteId && a.sourceType === sourceType && a.itemKey === itemKey && a.unit === unit && a.origin !== 'gap_fill');
    if (rows.length < 3) return null;
    const byMonth = {};
    rows.forEach((a) => { byMonth[a.month] = (byMonth[a.month] || 0) + a.quantity; });
    const vals = Object.values(byMonth);
    return { quantity: Math.round(median(vals) * 1000) / 1000, basedOnMonths: vals.length };
};

module.exports = { runChecks, estimateQuantity };
