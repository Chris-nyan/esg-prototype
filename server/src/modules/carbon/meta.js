// Reference data for setup and screening. Labels/guidance live in the client i18n (by key).

// Site types and the emission sources usually present there (pre-ticked during screening).
const SITE_TYPES = {
    office: ['electricity', 'refrigerant', 'stationary_fuel', 'mobile_fuel'],
    factory: ['electricity', 'stationary_fuel', 'refrigerant', 'mobile_fuel'],
    warehouse: ['electricity', 'mobile_fuel', 'refrigerant'],
    retail: ['electricity', 'refrigerant'],
    fleet_depot: ['mobile_fuel', 'electricity'],
    other: ['electricity'],
};

// GHG Protocol Scope 3 categories (ISO 14064-1:2018 categories 3–6 cover the same ground).
const SCOPE3_CATEGORIES = Array.from({ length: 15 }, (_, i) => String(i + 1));

const SOURCE_TYPES = ['stationary_fuel', 'mobile_fuel', 'refrigerant', 'electricity'];

// Validate and normalize a screening payload.
const normalizeScreening = (input, siteIds) => {
    const out = { sites: {}, scope3: {} };
    const sites = (input && input.sites) || {};
    for (const [siteId, types] of Object.entries(sites)) {
        if (!siteIds.has(siteId)) continue;
        out.sites[siteId] = [...new Set((Array.isArray(types) ? types : []).filter((t) => SOURCE_TYPES.includes(t)))];
    }
    const s3 = (input && input.scope3) || {};
    for (const cat of SCOPE3_CATEGORIES) {
        const v = s3[cat];
        if (!v) continue;
        out.scope3[cat] = { relevant: Boolean(v.relevant), reason: v.reason ? String(v.reason).slice(0, 1000) : '' };
    }
    return out;
};

module.exports = { SITE_TYPES, SCOPE3_CATEGORIES, SOURCE_TYPES, normalizeScreening };
