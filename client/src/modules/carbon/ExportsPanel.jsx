import React, { useState } from 'react';
import { FileText, FileSpreadsheet, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { errMsg } from './api';
import { field, labelCls } from './styles';
import { useCarbonT } from './i18n';
import { downloadOutput } from '@/lib/credits';
import { useTranslate } from '@/hooks/useTranslate';

// ISO 14064-1 style inventory report (PDF, EN/TH) and an auditor workbook (Excel).
const ExportsPanel = ({ inventory }) => {
  const t = useCarbonT();
  const tp = useTranslate(); // platform strings (credits prompts)
  const [lang, setLang] = useState('th');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  const run = async (key, fn) => {
    setBusy(key); setError('');
    try { await fn(); } catch (err) { setError(errMsg(err, err.message || t('error'))); } finally { setBusy(null); }
  };

  // The server builds both files and charges credits (free for an unchanged re-download).
  const downloadPdf = () => run('pdf', () => downloadOutput({ refType: 'carbon_inventory', refId: inventory.id, format: 'pdf', options: { lang }, fallbackName: `GHG-inventory-${inventory.year}-${lang}.pdf`, t: tp }));
  const downloadExcel = () => run('xlsx', () => downloadOutput({ refType: 'carbon_inventory', refId: inventory.id, format: 'xlsx', options: { lang }, fallbackName: `GHG-inventory-${inventory.year}-auditor.xlsx`, t: tp }));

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
