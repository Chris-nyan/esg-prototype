import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, Upload, Loader2, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { carbonApi, errMsg, SOURCE_TYPES } from './api';
import { useCarbonT, fill } from './i18n';

const HEADERS = ['site', 'month', 'sourceType', 'itemKey', 'quantity', 'unit', 'dataQuality', 'note'];

// Excel template + upload. The server validates every row and imports all or nothing.
const ImportPanel = ({ inventory, sites, factors, onImported }) => {
  const t = useCarbonT();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { ok, text, errors }

  const downloadTemplate = () => {
    const active = sites.filter((s) => s.isActive);
    const screened = inventory.screening?.sites || {};
    // One example row per screened site + source for January, so the shape is obvious.
    const examples = [];
    active.forEach((s) => (screened[s.id] || ['electricity']).forEach((type) => {
      const f = factors.find((x) => x.kind === (type === 'refrigerant' ? 'refrigerant' : 'fuel'));
      examples.push({
        site: s.name, month: 1, sourceType: type,
        itemKey: type === 'electricity' ? '' : (type === 'refrigerant' ? 'R-410A' : 'diesel'),
        quantity: '', unit: type === 'electricity' ? 'kWh' : type === 'refrigerant' ? 'kg' : (f?.units?.[0] || 'L'),
        dataQuality: 'measured', note: '',
      });
    }));
    const data = XLSX.utils.json_to_sheet(examples.length ? examples : [Object.fromEntries(HEADERS.map((h) => [h, '']))], { header: HEADERS });
    data['!cols'] = [{ wch: 22 }, { wch: 8 }, { wch: 16 }, { wch: 14 }, { wch: 12 }, { wch: 8 }, { wch: 12 }, { wch: 30 }];
    const lists = [
      ['Column', 'Allowed values'],
      ['site', active.map((s) => s.name).join(' | ')],
      ['month', '1-12, Jan-Dec, ม.ค.-ธ.ค., or 2026-03'],
      ['sourceType', SOURCE_TYPES.join(' | ')],
      ['itemKey (stationary_fuel / mobile_fuel)', factors.filter((f) => f.kind === 'fuel').map((f) => `${f.key} (${f.units.join('/')})`).join(' | ')],
      ['itemKey (refrigerant)', factors.filter((f) => f.kind === 'refrigerant').map((f) => f.key).join(' | ') + ' (kg)'],
      ['itemKey (electricity)', 'leave empty (kWh or MWh)'],
      ['dataQuality', 'measured | estimated'],
    ];
    const help = XLSX.utils.aoa_to_sheet(lists);
    help['!cols'] = [{ wch: 36 }, { wch: 110 }];
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, data, 'Data');
    XLSX.utils.book_append_sheet(book, help, 'Allowed values');
    XLSX.writeFile(book, `ghg-import-template-${inventory.year}.xlsx`);
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true); setResult(null);
    try {
      const book = XLSX.read(await file.arrayBuffer());
      const sheet = book.Sheets.Data || book.Sheets[book.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      // Accept headers case-insensitively.
      const rows = raw.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [HEADERS.find((h) => h.toLowerCase() === String(k).trim().toLowerCase()) || k, v])))
        .filter((r) => String(r.site || '').trim() || String(r.quantity || '').trim());
      const res = await carbonApi.importRows(inventory.id, rows);
      setResult({ ok: true, text: fill(t('imported_n'), { n: res.imported }) });
      onImported();
    } catch (err) {
      setResult({ ok: false, text: errMsg(err, t('error')), errors: err.response?.data?.errors || [] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 bg-white dark:bg-[#0B1120] space-y-3">
      <h3 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2"><FileSpreadsheet className="h-5 w-5 text-emerald-600" />{t('import_title')}</h3>
      <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">{t('import_help')}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="rounded-xl" onClick={downloadTemplate}><Download className="h-4 w-4 mr-2" />{t('download_template')}</Button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={upload} />
        <Button type="button" className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}{busy ? t('importing') : t('upload_file')}
        </Button>
      </div>
      {result && (
        <div className={result.ok ? 'text-sm text-emerald-700 dark:text-emerald-400' : 'text-sm text-red-600 dark:text-red-400'}>
          <p>{result.text}</p>
          {result.errors?.length > 0 && (
            <>
              <p className="mt-2 text-slate-700 dark:text-slate-300">{t('fix_rows')}</p>
              <ul className="mt-1 max-h-48 overflow-y-auto text-sm space-y-0.5">
                {result.errors.map((er) => <li key={er.row}><span className="font-semibold tabular-nums">{t('row')} {er.row}:</span> {er.error}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ImportPanel;
