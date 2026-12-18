// Excel outputs. Each returns an xlsx workbook; the server writes it to a buffer.
import * as XLSX from 'xlsx';

const sheet = (book, name, rows, widths) => {
  const sh = Array.isArray(rows[0]) ? XLSX.utils.aoa_to_sheet(rows) : XLSX.utils.json_to_sheet(rows);
  if (widths) sh['!cols'] = widths.map((w) => ({ wch: w }));
  XLSX.utils.book_append_sheet(book, sh, name);
};

// Carbon inventory auditor workbook. `t` = carbon module strings (Scope 3 category names).
export const carbonWorkbook = ({ inventory, companyName, acts, sites, checks, changes, t }) => {
  const s = inventory.summary;
  const siteById = Object.fromEntries(sites.map((x) => [x.id, x]));
  const book = XLSX.utils.book_new();
  sheet(book, 'Summary', [
    ['Organization', companyName], ['Inventory', inventory.name], ['Period', `${String(inventory.periodStart).slice(0, 10)} to ${String(inventory.periodEnd).slice(0, 10)}`],
    ['Consolidation approach', inventory.boundary], ['Base year', inventory.baseYear || ''], ['GWP', `IPCC ${inventory.gwpSet} 100-year`], ['Status', inventory.status], ['Verification', inventory.verification || 'Not verified'],
    [], ['Scope 1 (tCO2e)', s.byScope[1] / 1000], ['Scope 2 location-based (tCO2e)', s.byScope[2] / 1000], ['Total (tCO2e)', (s.byScope[1] + s.byScope[2]) / 1000],
    ['Equity-share adjusted', s.consolidation?.equityAdjusted ? 'Yes' : 'No'],
    ...(s.intensity ? [['Intensity', `${s.intensity.tPerUnit} tCO2e per ${s.intensity.label}`]] : []),
    [], ['Completeness (%)', checks.completenessPct], ['Estimated share of emissions (%)', checks.estimatedPct],
  ], [34, 60]);
  sheet(book, 'Activity data', acts.map((a) => ({
    Month: a.month, Site: siteById[a.siteId]?.name || a.siteId, Entity: siteById[a.siteId]?.entity?.name || '', Scope: a.scope, Source: a.sourceType, Item: a.itemKey,
    Quantity: a.quantity, Unit: a.unit, 'Data quality': a.dataQuality, Origin: a.origin,
    'CO2 (kg)': a.co2Kg, 'CH4 (kg)': a.ch4Kg, 'N2O (kg)': a.n2oKg, 'HFC/SF6 (kg CO2e)': a.hfcCo2eKg, 'Total (kg CO2e)': a.co2eKg,
    Factor: a.calc?.factorKey || 'site grid factor', 'Factor region': a.calc?.factorRegion || '', 'Factor version': a.calc?.factorVersion || '', 'Factor source': a.calc?.factorSource || a.calc?.siteFactorSource || '',
    'Energy (TJ)': a.calc?.energyTJ ?? '', 'NCV (MJ/kg)': a.calc?.ncv_MJ_per_kg ?? '', Density: a.calc?.density ?? '', 'Grid factor (kgCO2e/kWh)': a.calc?.grid_kgCO2e_per_kWh ?? '', 'Gas GWP': a.calc?.gasGwp ?? '',
    Note: a.note || '', Evidence: a.evidenceUrl || '', 'Entered at': a.createdAt,
  })));
  sheet(book, 'Emission factors', s.factorsUsed.map((f) => ({ Factor: f.key, Region: f.region, Version: f.version, Source: f.source, 'Needs expert review': f.needsReview ? 'Yes' : 'No' })), [16, 10, 10, 110, 18]);
  const scr = inventory.screening || { sites: {}, scope3: {} };
  sheet(book, 'Screening', [
    ['Site', 'Sources screened in'], ...sites.map((x) => [x.name, (scr.sites?.[x.id] || []).join(', ')]), [],
    ['Scope 3 category', 'Relevant', 'Reason'], ...Array.from({ length: 15 }, (_, i) => [t(`s3_${i + 1}`), scr.scope3?.[String(i + 1)]?.relevant ? 'Yes' : 'No', scr.scope3?.[String(i + 1)]?.reason || '']),
  ], [40, 14, 80]);
  sheet(book, 'Quality checks', checks.issues.map((i) => ({ Severity: i.severity, Type: i.type, Site: i.siteName || '', Source: i.sourceType || '', Month: i.month || '', Detail: i.ratio ? `${i.ratio}x usual` : (i.factors || []).join(', ') })));
  sheet(book, 'Change log', changes.map((c) => ({ When: c.createdAt, Who: c.actorEmail || '', Action: c.action, Summary: c.summary })), [24, 30, 16, 100]);
  return book;
};

// Stakeholder survey responses.
export const surveyWorkbook = ({ recipients }) => {
  const book = XLSX.utils.book_new();
  sheet(book, 'Stakeholder Responses', recipients.map((s) => ({
    Name: s.name || 'N/A',
    Email: s.email,
    Category: s.category || 'N/A',
    Type: s.external || 'N/A',
    Status: s.isSubmitted ? 'Responded' : 'Awaiting',
    'Submission Date': s.isSubmitted && s.submittedAt ? new Date(s.submittedAt).toISOString().slice(0, 10) : 'N/A',
    Comment: s.comment || '',
  })));
  return book;
};

// All ESG data metrics of a company.
export const dataHubWorkbook = ({ metrics }) => {
  const book = XLSX.utils.book_new();
  sheet(book, 'ESG data', metrics.map((m) => ({ Metric: m.metricKey, Value: m.value, Unit: m.unit || '', Year: m.year || '', Source: m.source || '', Added: m.createdAt })));
  return book;
};

export const writeXlsx = (book) => XLSX.write(book, { bookType: 'xlsx', type: 'buffer' });
