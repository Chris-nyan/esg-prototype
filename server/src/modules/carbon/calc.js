// GHG calculation engine (GHG Protocol Corporate Standard).
//   Emissions (kg CO2e) = Σ_gas  activity × emission factor(gas) × GWP(gas)
// Fuels:        quantity -> energy (TJ) via density/NCV, × kg/TJ per gas (CO2, CH4, N2O), × GWP.
// Refrigerants: kg leaked (≈ kg refilled, screening method) × GWP of the gas.
// Electricity:  kWh × grid factor (kg CO2e/kWh), location-based Scope 2.
const { GWP } = require('./factors');

const SOURCE_TYPES = {
    stationary_fuel: { scope: 1, kind: 'fuel', mode: 'stationary' },
    mobile_fuel: { scope: 1, kind: 'fuel', mode: 'mobile' },
    refrigerant: { scope: 1, kind: 'refrigerant' },
    electricity: { scope: 2, kind: 'grid' },
};

class CalcError extends Error {
    constructor(message) { super(message); this.status = 400; }
}

// Fuel quantity -> energy in TJ.
const fuelEnergyTJ = (quantity, unit, d) => {
    const MJ_PER_KG = d.ncv; // TJ/Gg == MJ/kg
    const fromKg = (kg) => (kg * MJ_PER_KG) / 1e6;
    switch (unit) {
        case 'kg': return { tj: fromKg(quantity), massKg: quantity };
        case 't': return { tj: fromKg(quantity * 1000), massKg: quantity * 1000 };
        case 'GJ': return { tj: quantity / 1000 };
        case 'MMBtu': return { tj: quantity * 1.055056e-3 };
        case 'L':
            if (!d.density_kg_per_L) throw new CalcError(`Unit L is not supported for this fuel`);
            return { tj: fromKg(quantity * d.density_kg_per_L), massKg: quantity * d.density_kg_per_L, density: d.density_kg_per_L };
        case 'm3':
            if (d.density_kg_per_m3) return { tj: fromKg(quantity * d.density_kg_per_m3), massKg: quantity * d.density_kg_per_m3, density: d.density_kg_per_m3 };
            if (d.density_kg_per_L) return { tj: fromKg(quantity * 1000 * d.density_kg_per_L), massKg: quantity * 1000 * d.density_kg_per_L, density: d.density_kg_per_L };
            throw new CalcError('Unit m3 is not supported for this fuel');
        default:
            throw new CalcError(`Unsupported unit "${unit}" for fuel`);
    }
};

const round = (n, dp = 6) => Math.round(n * 10 ** dp) / 10 ** dp;

// activity: { sourceType, itemKey, quantity, unit }, factor: CarbonFactor row, site: CarbonSite row
const calculate = ({ activity, factor, site, gwpSet = 'AR5' }) => {
    const type = SOURCE_TYPES[activity.sourceType];
    if (!type) throw new CalcError(`Unknown source type "${activity.sourceType}"`);
    const q = Number(activity.quantity);
    if (!Number.isFinite(q) || q < 0) throw new CalcError('Quantity must be a number ≥ 0');
    const gwp = GWP[gwpSet];
    if (!gwp) throw new CalcError(`Unknown GWP set "${gwpSet}"`);

    const audit = { gwpSet, gwp, input: { quantity: q, unit: activity.unit } };
    let co2 = 0; let ch4 = 0; let n2o = 0; let hfc = 0;

    if (type.kind === 'fuel') {
        const d = factor.data;
        const { tj, massKg, density } = fuelEnergyTJ(q, activity.unit, d);
        const ef = d[type.mode];
        co2 = tj * d.co2;
        ch4 = tj * ef.ch4;
        n2o = tj * ef.n2o;
        Object.assign(audit, {
            energyTJ: round(tj, 9), massKg: massKg != null ? round(massKg, 4) : undefined, density,
            ncv_MJ_per_kg: d.ncv, ef_kg_per_TJ: { CO2: d.co2, CH4: ef.ch4, N2O: ef.n2o }, mode: type.mode,
        });
    } else if (type.kind === 'refrigerant') {
        const kg = activity.unit === 't' ? q * 1000 : activity.unit === 'kg' ? q : null;
        if (kg == null) throw new CalcError(`Unsupported unit "${activity.unit}" for refrigerant (use kg)`);
        hfc = kg * factor.data.gwp;
        Object.assign(audit, { massKg: kg, gasGwp: factor.data.gwp, method: 'screening: quantity refilled ≈ quantity leaked' });
    } else if (type.kind === 'grid') {
        const kwh = activity.unit === 'MWh' ? q * 1000 : activity.unit === 'kWh' ? q : null;
        if (kwh == null) throw new CalcError(`Unsupported unit "${activity.unit}" for electricity (use kWh or MWh)`);
        const useSite = site && site.gridFactor != null;
        const ef = useSite ? site.gridFactor : factor && factor.data.co2e;
        if (ef == null) throw new CalcError(`No grid factor for ${site ? site.country : 'this site'}. Add a site-specific grid factor.`);
        hfc = 0;
        co2 = kwh * ef; // grid factors are CO2e; stored in co2Kg-equivalent slot below
        Object.assign(audit, { kWh: kwh, grid_kgCO2e_per_kWh: ef, gridFactorFrom: useSite ? 'site' : 'library', method: 'location-based' });
        if (useSite) audit.siteFactorSource = site.gridFactorSource || 'not stated';
    }

    const isGrid = type.kind === 'grid';
    const co2eKg = isGrid ? co2 : co2 * gwp.CO2 + ch4 * gwp.CH4 + n2o * gwp.N2O + hfc;

    return {
        scope: type.scope,
        co2Kg: isGrid ? 0 : round(co2),
        ch4Kg: round(ch4),
        n2oKg: round(n2o),
        hfcCo2eKg: round(hfc),
        co2eKg: round(co2eKg),
        calc: {
            ...audit,
            ...(factor ? { factorId: factor.id, factorKey: factor.key, factorRegion: factor.region, factorVersion: factor.version, factorSource: factor.source, needsReview: factor.needsReview } : {}),
            ...(isGrid ? { gridCo2eKg: round(co2) } : {}),
        },
    };
};

module.exports = { calculate, SOURCE_TYPES, CalcError };
