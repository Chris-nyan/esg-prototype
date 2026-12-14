import React, { useEffect, useState } from 'react';
import { Loader2, AlertTriangle, AlertCircle, Info, CheckCircle2, Wand2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { carbonApi, errMsg } from './api';
import { useCarbonT, fill } from './i18n';

const SEV = {
  error: { icon: AlertCircle, cls: 'text-red-700 dark:text-red-400' },
  warning: { icon: AlertTriangle, cls: 'text-amber-700 dark:text-amber-400' },
  info: { icon: Info, cls: 'text-slate-500 dark:text-slate-400' },
};

// Completeness against the screening + issues with one-click fixes.
const ChecksPanel = ({ inventory, locked, onChanged, onOpenScreening, refreshKey }) => {
  const t = useCarbonT();
  const [data, setData] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const months = t('months_short').split('|');
  const src = (k) => t(`src_${k}`);

  const load = () => carbonApi.checks(inventory.id).then(setData).catch((err) => setError(errMsg(err, t('error'))));
  useEffect(() => { load(); }, [inventory.id, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (key, fn) => {
    setBusyKey(key); setError('');
    try { await fn(); await load(); onChanged(); } catch (err) { setError(errMsg(err, t('error'))); } finally { setBusyKey(null); }
  };

  if (!data) return error ? <p className="text-sm text-red-600">{error}</p> : <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />;

  const text = (i) => {
    const v = { site: i.siteName, source: src(i.sourceType)?.toLowerCase?.() || i.sourceType, month: months[(i.month || 1) - 1], ratio: i.ratio, pct: i.pct, factors: (i.factors || []).join(', '), months: i.months ? monthRanges(i.months) : '', n: i.months?.length };
    return fill(t(`issue_${i.type}`), v);
  };
  // Group missing months per site + source into one line ("Feb, Mar, May–Dec (10 months)").
  const monthRanges = (ms) => {
    const sorted = [...ms].sort((a, b) => a - b);
    const out = [];
    for (let i = 0; i < sorted.length; i += 1) {
      let j = i;
      while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j += 1;
      out.push(j - i >= 2 ? `${months[sorted[i] - 1]}–${months[sorted[j] - 1]}` : sorted.slice(i, j + 1).map((m) => months[m - 1]).join(', '));
      i = j;
    }
    return out.join(', ');
  };
  const grouped = [];
  const groups = {};
  data.issues.forEach((i) => {
    if (i.type !== 'missing') { grouped.push(i); return; }
    const k = `${i.siteId}|${i.sourceType}`;
    if (!groups[k]) { groups[k] = { ...i, type: 'missing_group', months: [], estimable: [] }; grouped.push(groups[k]); }
    groups[k].months.push(i.month);
    if (i.estimate) groups[k].estimable.push({ month: i.month, ...i.estimate });
  });
  const LIMIT = 12;
  const shown = expanded ? grouped : grouped.slice(0, LIMIT);
  const pct = data.completenessPct;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[16rem_minmax(0,1fr)] items-center">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{t('completeness')}</p>
          <p className="text-4xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">{pct}%</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{fill(t('cells'), { f: data.filledCells, e: data.expectedCells })}</p>
        </div>
        <div className="h-3 rounded-full bg-emerald-100 dark:bg-emerald-950 overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t('completeness')}>
          <div className={cn('h-full rounded-full', pct >= 90 ? 'bg-emerald-600' : pct >= 60 ? 'bg-amber-500' : 'bg-orange-500')} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">{t('issues')}</h3>
        {!grouped.length && <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2"><CheckCircle2 className="h-4 w-4" />{t('all_good')}</p>}
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
          {shown.map((i, idx) => {
            const S = SEV[i.severity] || SEV.info;
            const key = `${i.type}-${i.siteId || ''}-${i.sourceType || ''}-${i.month || ''}-${i.activityId || idx}`;
            return (
              <li key={key} className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-3 text-sm">
                <span className={cn('inline-flex items-center gap-1.5 font-semibold whitespace-nowrap', S.cls)}><S.icon className="h-4 w-4" />{t(`sev_${i.severity}`)}</span>
                <span className="flex-1 text-slate-800 dark:text-slate-200">{text(i)}</span>
                {!locked && i.type === 'missing_group' && i.estimable.length > 0 && (
                  <Button size="sm" variant="outline" className="rounded-lg whitespace-nowrap" title={t('estimate_hint')} disabled={busyKey !== null}
                    onClick={() => act(key, async () => {
                      for (const e of i.estimable) {
                        await carbonApi.gapFill(inventory.id, { siteId: i.siteId, sourceType: i.sourceType, itemKey: e.itemKey, unit: e.unit, month: e.month });
                      }
                    })}>
                    {busyKey === key ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Wand2 className="h-4 w-4 mr-1" />}{fill(t('estimate_all'), { n: i.estimable.length })}
                  </Button>
                )}
                {!locked && i.type === 'duplicate' && (
                  <Button size="sm" variant="outline" className="rounded-lg" disabled={busyKey !== null} onClick={() => act(key, () => carbonApi.deleteActivity(i.activityId))}>
                    {busyKey === key ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Trash2 className="h-4 w-4 mr-1" />}{t('delete_dup')}
                  </Button>
                )}
                {(i.type === 'no_screening' || i.type === 'not_screened') && (
                  <Button size="sm" variant="outline" className="rounded-lg" onClick={onOpenScreening}>{t('go_screening')}</Button>
                )}
              </li>
            );
          })}
        </ul>
        {grouped.length > LIMIT && !expanded && (
          <button type="button" className="mt-2 text-sm font-semibold text-blue-600 hover:underline" onClick={() => setExpanded(true)}>{fill(t('show_more'), { n: grouped.length - LIMIT })}</button>
        )}
      </div>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
};

export default ChecksPanel;
