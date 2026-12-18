import React, { useState } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { pdf } from '@react-pdf/renderer';
import { FileText, FileSpreadsheet, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { carbonApi, errMsg } from './api';
import { field, labelCls } from './styles';
import { useCarbonT } from './i18n';
import InventoryReportPDF from './InventoryReportPDF';
import { chargeForOutput } from '@/lib/credits';
import { useTranslate } from '@/hooks/useTranslate';

const save = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const loadAll = async (inv) => {
  const [acts, sites, entities, checks, changes, profile] = await Promise.all([
    carbonApi.activities(inv.id), carbonApi.sites(), carbonApi.entities(), carbonApi.checks(inv.id), carbonApi.changes(inv.id),
    axios.get(`${import.meta.env.VITE_API_URL}/api/company/profile`).then((r) => r.data).catch(() => ({})),
  ]);
  return { acts, sites, entities, checks, changes, companyName: profile.name || '' };
};

// ISO 14064-1 style inventory report (PDF, EN/TH) and an auditor workbook (Excel).
const ExportsPanel = ({ inventory }) => {
  const t = useCarbonT();
  const tp = useTranslate(); // platform strings (credits prompts)
  const [lang, setLang] = useState('th');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const s = inventory.summary;

  const run = async (key, fn) => {
    setBusy(key); setError('');
    try { await fn(); } catch (err) { setError(errMsg(err, err.message || t('error'))); } finally { setBusy(null); }
  };

  const downloadPdf = () => run('pdf', async () => {
    if (!(await chargeForOutput({ refType: 'carbon_inventory', refId: inventory.id, format: 'pdf', t: tp }))) return;
    const d = await loadAll(inventory);
    const blob = await pdf(<InventoryReportPDF lang={lang} companyName={d.companyName} inventory={inventory} summary={s} sites={d.sites} entities={d.entities} checks={d.checks} />).toBlob();
    save(blob, `GHG-inventory-${inventory.year}-${lang}.pdf`);
  });

  const downloadExcel = () => run('xlsx', async () => {
    if (!(await chargeForOutput({ refType: 'carbon_inventory', refId: inventory.id, format: 'xlsx', t: tp }))) return;
    const d = await loadAll(inventory);
    const siteById = Object.fromEntries(d.sites.map((x) => [x.id, x]));
    const book = XLSX.utils.book_new();
    const add = (name, rows, widths) => {
      const sh = Array.isArray(rows[0]) ? XLSX.utils.aoa_to_sheet(rows) : XLSX.utils.json_to_sheet(rows);
      if (widths) sh['!cols'] = widths.map((w) => ({ wch: w }));
      XLSX.utils.book_append_sheet(book, sh, name);
    };
    add('Summary', [
      ['Organization', d.companyName], ['Inventory', inventory.name], ['Period', `${inventory.periodStart.slice(0, 10)} to ${inventory.periodEnd.slice(0, 10)}`],
      ['Consolidation approach', inventory.boundary], ['Base year', inventory.baseYear || ''], ['GWP', `IPCC ${inventory.gwpSet} 100-year`], ['Status', inventory.status], ['Verification', inventory.verification || 'Not verified'],
      [], ['Scope 1 (tCO2e)', s.byScope[1] / 1000], ['Scope 2 location-based (tCO2e)', s.byScope[2] / 1000], ['Total (tCO2e)', (s.byScope[1] + s.byScope[2]) / 1000],
      ['Equity-share adjusted', s.consolidation?.equityAdjusted ? 'Yes' : 'No'],
      ...(s.intensity ? [['Intensity', `${s.intensity.tPerUnit} tCO2e per ${s.intensity.label}`]] : []),
      [], ['Completeness (%)', d.checks.completenessPct], ['Estimated share of emissions (%)', d.checks.estimatedPct],
    ], [34, 60]);
    add('Activity data', d.acts.map((a) => ({
      Month: a.month, Site: siteById[a.siteId]?.name || a.siteId, Entity: siteById[a.siteId]?.entity?.name || '', Scope: a.scope, Source: a.sourceType, Item: a.itemKey,
      Quantity: a.quantity, Unit: a.unit, 'Data quality': a.dataQuality, Origin: a.origin,
      'CO2 (kg)': a.co2Kg, 'CH4 (kg)': a.ch4Kg, 'N2O (kg)': a.n2oKg, 'HFC/SF6 (kg CO2e)': a.hfcCo2eKg, 'Total (kg CO2e)': a.co2eKg,
      'Factor': a.calc?.factorKey || 'site grid factor', 'Factor region': a.calc?.factorRegion || '', 'Factor version': a.calc?.factorVersion || '', 'Factor source': a.calc?.factorSource || a.calc?.siteFactorSource || '',
      'Energy (TJ)': a.calc?.energyTJ ?? '', 'NCV (MJ/kg)': a.calc?.ncv_MJ_per_kg ?? '', 'Density': a.calc?.density ?? '', 'Grid factor (kgCO2e/kWh)': a.calc?.grid_kgCO2e_per_kWh ?? '', 'Gas GWP': a.calc?.gasGwp ?? '',
      Note: a.note || '', Evidence: a.evidenceUrl || '', 'Entered at': a.createdAt,
    })));
    add('Emission factors', s.factorsUsed.map((f) => ({ Factor: f.key, Region: f.region, Version: f.version, Source: f.source, 'Needs expert review': f.needsReview ? 'Yes' : 'No' })), [16, 10, 10, 110, 18]);
    const scr = inventory.screening || { sites: {}, scope3: {} };
    add('Screening', [
      ['Site', 'Sources screened in'], ...d.sites.map((x) => [x.name, (scr.sites[x.id] || []).join(', ')]), [],
      ['Scope 3 category', 'Relevant', 'Reason'], ...Array.from({ length: 15 }, (_, i) => [t(`s3_${i + 1}`), scr.scope3[String(i + 1)]?.relevant ? 'Yes' : 'No', scr.scope3[String(i + 1)]?.reason || '']),
    ], [40, 14, 80]);
    add('Quality checks', d.checks.issues.map((i) => ({ Severity: i.severity, Type: i.type, Site: i.siteName || '', Source: i.sourceType || '', Month: i.month || '', Detail: i.ratio ? `${i.ratio}x usual` : (i.factors || []).join(', ') })));
    add('Change log', d.changes.map((c) => ({ When: c.createdAt, Who: c.actorEmail || '', Action: c.action, Summary: c.summary })), [24, 30, 16, 100]);
    const out = XLSX.write(book, { bookType: 'xlsx', type: 'array' });
    save(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `GHG-inventory-${inventory.year}-auditor.xlsx`);
  });

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-slate-900 dark:text-slate-100">{t('exports_title')}</h3>
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="sm:w-48"><label className={labelCls} htmlFor="pdf-lang">{t('pdf_lang')}</label>
          <select id="pdf-lang" className={field} value={lang} onChange={(e) => setLang(e.target.value)}><option value="th">ไทย</option><option value="en">English</option></select></div>
        <Button className="h-11 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white" disabled={busy !== null} onClick={downloadPdf}>
          {busy === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileText className="h-4 w-4 mr-2" />}{busy === 'pdf' ? t('preparing') : t('export_pdf')}
        </Button>
        <Button variant="outline" className="h-11 rounded-xl" disabled={busy !== null} onClick={downloadExcel}>
          {busy === 'xlsx' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileSpreadsheet className="h-4 w-4 mr-2" />}{busy === 'xlsx' ? t('preparing') : t('export_excel')}
        </Button>
      </div>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
};

export default ExportsPanel;
