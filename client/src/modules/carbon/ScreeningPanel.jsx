import React from 'react';
import { cn } from '@/lib/utils';
import { SOURCE_TYPES } from './api';
import { useCarbonT } from './i18n';

// Source screening: which sources exist at each site, and which Scope 3 categories are relevant.
// value = { sites: { [siteId]: [sourceType] }, scope3: { [cat]: { relevant, reason } } }
const ScreeningPanel = ({ sites, value, onChange, readOnly }) => {
  const t = useCarbonT();
  const setSite = (siteId, type, on) => {
    const cur = new Set(value.sites[siteId] || []);
    if (on) cur.add(type); else cur.delete(type);
    onChange({ ...value, sites: { ...value.sites, [siteId]: [...cur] } });
  };
  const setCat = (cat, patch) => onChange({ ...value, scope3: { ...value.scope3, [cat]: { relevant: false, reason: '', ...(value.scope3[cat] || {}), ...patch } } });

  return (
    <div className="space-y-8">
      <section>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">{t('screen_sources_title')}</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">{t('screen_sources_help')}</p>
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
              <th className="px-4 py-3">{t('site')}</th>
              {SOURCE_TYPES.map((s) => <th key={s} className="px-3 py-3 text-center">{t(`src_${s}`)}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sites.filter((s) => s.isActive).map((site) => (
                <tr key={site.id}>
                  <td className="px-4 py-3"><span className="font-medium text-slate-900 dark:text-slate-100">{site.name}</span><span className="block text-xs text-slate-500">{t(`type_${site.siteType || 'other'}`)}</span></td>
                  {SOURCE_TYPES.map((type) => {
                    const on = (value.sites[site.id] || []).includes(type);
                    return (
                      <td key={type} className="px-3 py-3 text-center">
                        <input type="checkbox" aria-label={`${site.name}: ${t(`src_${type}`)}`} className="h-5 w-5 accent-emerald-600 disabled:opacity-60" checked={on} disabled={readOnly} onChange={(e) => setSite(site.id, type, e.target.checked)} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">{t('scope3_title')}</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">{t('scope3_help')}</p>
        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
          {Array.from({ length: 15 }, (_, i) => String(i + 1)).map((cat) => {
            const v = value.scope3[cat] || { relevant: false, reason: '' };
            return (
              <li key={cat} className="grid gap-2 md:grid-cols-[minmax(0,18rem)_auto_minmax(0,1fr)] items-center px-4 py-3">
                <span className="text-sm text-slate-800 dark:text-slate-200">{t(`s3_${cat}`)}</span>
                <label className={cn('inline-flex items-center gap-2 text-sm whitespace-nowrap', v.relevant ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-slate-500')}>
                  <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={v.relevant} disabled={readOnly} onChange={(e) => setCat(cat, { relevant: e.target.checked })} />{t('relevant')}
                </label>
                <input aria-label={`${t('reason')}: ${t(`s3_${cat}`)}`} placeholder={t('reason_ph')} disabled={readOnly} value={v.reason}
                  onChange={(e) => setCat(cat, { reason: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 dark:text-slate-200 px-3 text-sm disabled:opacity-70" />
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};

export default ScreeningPanel;
