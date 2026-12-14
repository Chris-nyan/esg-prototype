// Emission factor library — starter set (version 2026.1). Seeded into CarbonFactor on first use.
// RecyGlo should have a GHG specialist review these before clients rely on them; rows with
// needsReview=true are flagged in the UI and in the audit trail.
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const VERSION = '2026.1';

// GWP (100-year) sets. AR5 = IPCC Fifth Assessment Report (used by GHG Protocol/TGO reporting).
const GWP = {
    AR5: { CO2: 1, CH4: 28, N2O: 265 },
};

// --- Fuels: IPCC 2006 Guidelines, Vol. 2 (Energy) default values ---
// ncv: net calorific value, TJ/Gg (= MJ/kg). co2/ch4/n2o: kg per TJ.
// stationary: Table 2.3 (manufacturing industries & construction); mobile: Table 3.2.2 (road transport,
// gasoline = uncontrolled). density: typical values used to convert volume to mass (assumption; a
// supplier's stated density is better when known).
const IPCC = 'IPCC 2006 Guidelines for National GHG Inventories, Vol. 2 Energy (default NCV and emission factors)';
const FUELS = [
    {
        key: 'diesel', label: 'Diesel (gas/diesel oil)', units: ['L', 'm3', 'kg', 't', 'GJ'],
        data: { ncv: 43.0, density_kg_per_L: 0.84, co2: 74100, stationary: { ch4: 3, n2o: 0.6 }, mobile: { ch4: 3.9, n2o: 3.9 } },
    },
    {
        key: 'gasoline', label: 'Gasoline / petrol', units: ['L', 'm3', 'kg', 't', 'GJ'],
        data: { ncv: 44.3, density_kg_per_L: 0.74, co2: 69300, stationary: { ch4: 3, n2o: 0.6 }, mobile: { ch4: 33, n2o: 3.2 } },
    },
    {
        key: 'lpg', label: 'LPG', units: ['kg', 't', 'L', 'GJ'],
        data: { ncv: 47.3, density_kg_per_L: 0.54, co2: 63100, stationary: { ch4: 1, n2o: 0.1 }, mobile: { ch4: 62, n2o: 0.2 } },
    },
    {
        key: 'natural_gas', label: 'Natural gas', units: ['m3', 'GJ', 'MMBtu', 'kg', 't'],
        data: { ncv: 48.0, density_kg_per_m3: 0.717, co2: 56100, stationary: { ch4: 1, n2o: 0.1 }, mobile: { ch4: 92, n2o: 3 } },
    },
    {
        key: 'fuel_oil', label: 'Fuel oil (residual)', units: ['L', 'm3', 'kg', 't', 'GJ'],
        data: { ncv: 40.4, density_kg_per_L: 0.94, co2: 77400, stationary: { ch4: 3, n2o: 0.6 }, mobile: { ch4: 3, n2o: 0.6 } },
    },
];

// --- Refrigerants & fugitive gases: GWP (AR5, 100-year). Blends computed from component gases. ---
const AR5_GWP = 'IPCC AR5 (2013) 100-year GWP; blends weighted from components (R-32 677, R-125 3170, R-134a 1300, R-143a 4800)';
const REFRIGERANTS = [
    { key: 'R-410A', label: 'R-410A', gwp: 1924 }, // 50% R-32 + 50% R-125
    { key: 'R-32', label: 'R-32', gwp: 677 },
    { key: 'R-134a', label: 'R-134a', gwp: 1300 },
    { key: 'R-404A', label: 'R-404A', gwp: 3943 }, // 44% R-125, 52% R-143a, 4% R-134a
    { key: 'R-407C', label: 'R-407C', gwp: 1624 }, // 23% R-32, 25% R-125, 52% R-134a
    { key: 'R-507A', label: 'R-507A', gwp: 3985 }, // 50% R-125 + 50% R-143a
    { key: 'R-23', label: 'R-23', gwp: 12400 },
    { key: 'SF6', label: 'SF6 (switchgear)', gwp: 23500 },
];

// --- Grid electricity (location-based Scope 2), kg CO2e per kWh ---
const GRID = [
    {
        key: 'grid', region: 'TH', label: 'Thailand national grid',
        data: { co2e: 0.4999 },
        // Citation only (it is copied into GRI 305). needsReview=true makes the app warn until a GHG
        // specialist confirms the value against TGO's latest publication.
        source: 'Thailand Greenhouse Gas Management Organization (TGO), grid electricity emission factor for organizational carbon footprint (CFO)',
        needsReview: true,
    },
];

const SEED = [
    ...FUELS.map((f) => ({ key: f.key, kind: 'fuel', region: 'GLOBAL', data: { ...f.data, label: f.label, units: f.units }, source: IPCC, needsReview: false })),
    ...REFRIGERANTS.map((r) => ({ key: r.key, kind: 'refrigerant', region: 'GLOBAL', data: { gwp: r.gwp, label: r.label, units: ['kg'] }, source: AR5_GWP, needsReview: false })),
    ...GRID.map((g) => ({ key: g.key, kind: 'grid', region: g.region, data: { ...g.data, label: g.label, units: ['kWh', 'MWh'] }, source: g.source, needsReview: g.needsReview })),
];

// Insert any missing seed rows (idempotent). Called lazily by the module.
let ensured = null;
const ensureFactors = () => {
    if (!ensured) {
        ensured = (async() => {
            for (const f of SEED) {
                await prisma.carbonFactor.upsert({
                    where: { key_region_version: { key: f.key, region: f.region, version: VERSION } },
                    update: { data: f.data, source: f.source, needsReview: f.needsReview },
                    create: { ...f, version: VERSION },
                });
            }
        })().catch((err) => { ensured = null; throw err; });
    }
    return ensured;
};

module.exports = { GWP, VERSION, ensureFactors };
