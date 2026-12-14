// Builds GRI 305 (Emissions 2016) answers from a locked inventory summary.
// Keys are the question texts used by the report wizard (client/src/data/new_topic.json, id
// "305 Emissions 2016"); the client merges them into the report's existing answers.
// Answers never contain blank lines: the wizard stores one disclosure's answers joined by "\n\n".

const fmt = (n, dp = 1) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
const t = (kg) => kg / 1000; // kg -> metric tons

const BOUNDARY = {
    operational_control: 'Operational control',
    financial_control: 'Financial control',
    equity_share: 'Equity share',
};

// summary: output of summarize(); inv: inventory row; baseYear: optional { scope1Kg, scope2Kg }
const buildGri305 = ({ inv, summary, baseYear }) => {
    const period = `${new Date(inv.periodStart).toISOString().slice(0, 10)} to ${new Date(inv.periodEnd).toISOString().slice(0, 10)}`;
    const s1 = t(summary.byScope[1] || 0);
    const s2 = t(summary.byScope[2] || 0);
    const gases = ['CO2', 'CH4', 'N2O'];
    if (summary.hasFugitive) gases.push('HFCs');
    if (summary.hasSF6) gases.push('SF6');

    const sources = [...new Set(summary.factorsUsed.map((f) => f.source))];
    const measuredPct = summary.activityCount ? Math.round((summary.measuredCount / summary.activityCount) * 100) : 0;

    const answers = {
        'Gross direct (Scope 1) GHG emissions in metric tons of CO2 equivalent': `${fmt(s1, 2)} tCO2e (${period}).`,
        'Gases included in the calculation whether CO2, CH4, N2O, HFCs, PFCs, sf6, nf3, or all': `${gases.join(', ')}.`,
        'Biogenic CO2 emissions in metric tons of CO2 equivalent': 'Not applicable: no biomass fuels are included in this inventory.',
        'Source of the emission factors and the global warming potential (GWP) rates used, or a reference to the gwp source': `Emission factors: ${sources.join('; ')}. GWP: IPCC ${inv.gwpSet} (100-year).`,
        'Consolidation approach for emissions whether equity share, financial control, or operational control': `${BOUNDARY[inv.boundary] || inv.boundary}.`,
        'Standards, methodologies, assumptions, and/or calculation tools used': `GHG Protocol Corporate Accounting and Reporting Standard and GHG Protocol Scope 2 Guidance (location-based method). Emissions = activity data x emission factor x GWP, calculated in the RecyGlo ESG Platform carbon module across ${summary.siteCount} site(s). Fuel volumes converted with net calorific values and typical densities; refrigerant emissions estimated from quantities refilled. ${measuredPct}% of activity records are measured data; the rest are estimates.`,
        'Gross location-based energy indirect (Scope 2) GHG emissions in metric tons of CO2 equivalent': `${fmt(s2, 2)} tCO2e (location-based, ${period}).`,
        'If available, the gases included in the calculation whether CO2, CH4, N2O, HFCs, PFCs, sf6, nf3, or all': 'Grid emission factors are expressed in CO2 equivalent (CO2e).',
    };

    if (inv.baseYear) {
        answers['Base year for the calculation, if applicable, including:'] = `${inv.baseYear}.`;
        if (inv.baseYearNote) answers['The rationale for choosing it'] = inv.baseYearNote.replace(/\n{2,}/g, '\n');
        if (baseYear) answers['Emissions in the base year'] = `Scope 1: ${fmt(t(baseYear.scope1Kg), 2)} tCO2e; Scope 2 (location-based): ${fmt(t(baseYear.scope2Kg), 2)} tCO2e.`;
    }

    if (inv.intensityValue && inv.intensityLabel) {
        const ratio = (s1 + s2) / inv.intensityValue;
        answers['GHG emissions intensity ratio for the organization'] = `${fmt(ratio, 3)} tCO2e per ${inv.intensityLabel}.`;
        answers['Organization-specific metric (the denominator) chosen to calculate the ratio'] = `${inv.intensityLabel} (${fmt(inv.intensityValue, 2)}).`;
        answers['Types of GHG emissions included in the intensity ratio whether direct (Scope 1), energy indirect (Scope 2), and/or other indirect (Scope 3)'] = 'Scope 1 and Scope 2 (location-based).';
    }

    // Safety: no blank lines inside any answer.
    Object.keys(answers).forEach((k) => { answers[k] = String(answers[k]).replace(/\n{2,}/g, '\n'); });
    return answers;
};

module.exports = { buildGri305, GRI305_DISCLOSURE_ID: '305 Emissions 2016' };
