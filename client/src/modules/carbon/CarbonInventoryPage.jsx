import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Loader2, Lock, Unlock, Plus, Pencil, Trash2, AlertTriangle, ArrowLeft, Paperclip, Check } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';
import { carbonApi, errMsg, fmtT } from './api';
import { field, labelCls, SCOPE_COLORS } from './styles';
import { useCarbonT } from './i18n';
import ActivityForm from './ActivityForm';
import SendToReport from './SendToReport';
import ScreeningPanel from './ScreeningPanel';
import ImportPanel from './ImportPanel';
import ChecksPanel from './ChecksPanel';
import HistoryPanel from './HistoryPanel';
import ExportsPanel from './ExportsPanel';

// Guided steps (URL ?tab=...). Old tab names map onto the new steps so existing links keep working.
const TABS = ['setup', 'screening', 'collect', 'check', 'results', 'disclose', 'history'];
const LEGACY = { overview: 'results', data: 'collect', complete: 'check', settings: 'setup', report: 'disclose' };

const Tile = ({ label, value, sub }) => (
  <Card className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-[#0B1120]"><CardContent className="p-5">
    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">{value}</p>
    {sub && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
  </CardContent></Card>
);

// Horizontal bars as HTML rows: label | bar | value (value has its own column so it never overflows).
const BarList = ({ rows, total, color }) => (
  <ul className="space-y-2.5">
    {rows.map((r) => (
      <li key={r.key} className="grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
        <span className="truncate text-slate-700 dark:text-slate-300" title={r.label}>{r.label}</span>
        <span className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <span className="block h-full rounded-full" style={{ width: `${total ? Math.max(2, (r.kg / total) * 100) : 0}%`, background: color }} />
        </span>
        <span className="tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">{fmtT(r.kg)}</span>
      </li>
    ))}
  </ul>
);

const CarbonInventoryPage = () => {
  const t = useCarbonT();
  const { invId } = useParams();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [inv, setInv] = useState(null);
  const [activities, setActivities] = useState([]);
  const [sites, setSites] = useState([]);
  const [factors, setFactors] = useState([]);
  const [canManage, setCanManage] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = LEGACY[searchParams.get('tab')] || searchParams.get('tab');
  const tab = TABS.includes(rawTab) ? rawTab : 'results';
  const setTab = (k) => setSearchParams(k === 'results' ? {} : { tab: k }, { replace: true });
  const [screening, setScreening] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [settings, setSettings] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const months = t('months_short').split('|');
  const colors = SCOPE_COLORS[theme === 'dark' ? 'dark' : 'light'];

  const load = async () => {
    const [i, a, s, f, st] = await Promise.all([carbonApi.inventory(invId), carbonApi.activities(invId), carbonApi.sites(), carbonApi.factors(), carbonApi.status()]);
    setInv(i); setActivities(a); setSites(s); setFactors(f); setCanManage(st.canManage);
    setSettings({ name: i.name, baseYear: i.baseYear ?? '', baseYearNote: i.baseYearNote || '', boundary: i.boundary, intensityLabel: i.intensityLabel || '', intensityValue: i.intensityValue ?? '', verification: i.verification || '' });
    setScreening(i.screening || { sites: {}, scope3: {} });
    setRefreshKey((k) => k + 1);
  };
  useEffect(() => { load().catch((err) => setError(errMsg(err, t('error')))); }, [invId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !inv) return <p className="text-red-600">{error}</p>;
  if (!inv) return <div className="flex h-[50vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-emerald-600" /></div>;

  const s = inv.summary;
  const locked = inv.status === 'locked';
  const siteName = Object.fromEntries(sites.map((x) => [x.id, x.name]));
  const itemLabel = (a) => (a.sourceType === 'electricity' ? t('src_electricity') : factors.find((f) => f.key === a.itemKey)?.label || a.itemKey);

  const toggleLock = async () => {
    let reason = '';
    if (locked) {
      reason = window.prompt(t('unlock_reason')) || '';
      if (!reason.trim()) return;
    } else if (!window.confirm(t('lock_confirm'))) return;
    setBusy(true); setError('');
    try { if (locked) await carbonApi.unlock(inv.id, reason); else await carbonApi.lock(inv.id); await load(); } catch (err) { setError(errMsg(err, t('error'))); } finally { setBusy(false); }
  };

  const saveScreening = async () => {
    setBusy(true); setError(''); setNotice('');
    try { await carbonApi.saveScreening(inv.id, screening); await load(); setNotice(t('screening_saved')); } catch (err) { setError(errMsg(err, t('error'))); } finally { setBusy(false); }
  };

  const removeActivity = async (a) => {
    if (!window.confirm(t('remove_confirm'))) return;
    try { await carbonApi.deleteActivity(a.id); await load(); } catch (err) { setError(errMsg(err, t('error'))); }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      await carbonApi.updateInventory(inv.id, { ...settings, baseYear: settings.baseYear === '' ? null : Number(settings.baseYear), intensityValue: settings.intensityValue === '' ? null : Number(settings.intensityValue) });
      await load(); setNotice(t('saved'));
    } catch (err) { setError(errMsg(err, t('error'))); } finally { setBusy(false); }
  };

  const monthData = s.months.map((m) => ({ name: months[m.month - 1], scope1: m.scope1Kg / 1000, scope2: m.scope2Kg / 1000 }));
  const sourceRows = s.bySource.map((r) => ({ ...r, label: t(`src_${r.key}`) }));
  const tabLabel = { setup: t('step_setup'), screening: t('step_screening'), collect: t('step_collect'), check: t('step_check'), results: t('step_results'), disclose: t('step_disclose'), history: t('step_history') };
  const hasScreening = Boolean(inv.screening && Object.keys(inv.screening.sites || {}).length);
  const done = { setup: true, screening: hasScreening, collect: s.activityCount > 0, check: locked };

  return (
    <div className="max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button type="button" onClick={() => navigate('/app/carbon')} className="text-sm text-slate-500 hover:text-blue-600 inline-flex items-center gap-1"><ArrowLeft className="h-4 w-4" />{t('title')}</button>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-3">
            {inv.name}
            <span className={locked ? 'inline-flex items-center gap-1 text-xs font-semibold rounded-full px-2.5 py-1 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:ring-emerald-800/60' : 'text-xs font-semibold rounded-full px-2.5 py-1 bg-slate-100 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'}>
              {locked && <Lock className="h-3 w-3" />}{locked ? t('locked') : t('draft')}
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t('methodology')}</p>
        </div>
        {canManage && (
          <Button variant={locked ? 'outline' : 'default'} onClick={toggleLock} disabled={busy} className={cn('rounded-xl', !locked && 'bg-emerald-700 hover:bg-emerald-800 text-white')}>
            {locked ? <Unlock className="h-4 w-4 mr-2" /> : <Lock className="h-4 w-4 mr-2" />}{locked ? t('unlock') : t('lock')}
          </Button>
        )}
      </div>

      {s.needsReview && <div className="flex items-start gap-2 p-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 dark:bg-amber-900/20 dark:border-amber-800/50 dark:text-amber-200 text-sm"><AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />{t('review_warning')}</div>}
      {locked && tab === 'collect' && <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2"><Lock className="h-4 w-4" />{t('locked_notice')}</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {/* Steps */}
      <nav aria-label={t('title')} className="overflow-x-auto">
        <ol className="flex min-w-max gap-1 border-b border-slate-200 dark:border-slate-800" role="tablist">
          {TABS.map((k, i) => (
            <li key={k}>
              <button role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={cn('flex items-center gap-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition-colors', tab === k ? 'border-emerald-600 text-slate-900 dark:text-slate-100' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200')}>
                {k !== 'history' && (
                  <span className={cn('h-5 w-5 rounded-full text-[11px] flex items-center justify-center', done[k] ? 'bg-emerald-600 text-white' : tab === k ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'bg-slate-100 text-slate-500 dark:bg-slate-800')}>
                    {done[k] ? <Check className="h-3 w-3" /> : i + 1}
                  </span>
                )}
                {tabLabel[k]}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {tab === 'results' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Tile label={t('total')} value={`${fmtT(s.totalKg)}`} sub={t('tco2e')} />
            <Tile label={t('scope1')} value={fmtT(s.byScope[1])} sub={t('tco2e')} />
            <Tile label={t('scope2')} value={fmtT(s.byScope[2])} sub={t('tco2e')} />
            <Tile label={t('intensity')} value={s.intensity ? s.intensity.tPerUnit.toLocaleString('en-US', { maximumFractionDigits: 3 }) : '—'} sub={s.intensity ? `${t('tco2e')} ${t('per')} ${s.intensity.label}` : t('intensity_hint')} />
          </div>
          {!s.activityCount ? <p className="text-slate-500 dark:text-slate-400">{t('no_data')}</p> : (
            <>
              <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800">
                <CardHeader className="pb-2"><CardTitle className="text-base dark:text-slate-100">{t('by_month')} ({t('tco2e')})</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
                        <CartesianGrid vertical={false} stroke={theme === 'dark' ? '#1e293b' : '#eef2f0'} />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: theme === 'dark' ? '#9c9c9c' : '#666', fontSize: 12 }} />
                        <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: theme === 'dark' ? '#9c9c9c' : '#666', fontSize: 12 }} />
                        <Tooltip cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                          contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', background: theme === 'dark' ? '#0f172a' : '#fff', color: theme === 'dark' ? '#e2e8f0' : '#0f172a' }}
                          formatter={(v, n) => [`${Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t('tco2e')}`, n]} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} formatter={(value) => <span style={{ color: theme === 'dark' ? '#cbd5e1' : '#334155' }}>{value}</span>} />
                        <Bar isAnimationActive={false} dataKey="scope1" name={t('scope1')} stackId="s" fill={colors[1]} stroke={theme === 'dark' ? '#0B1120' : '#fff'} strokeWidth={2} />
                        <Bar isAnimationActive={false} dataKey="scope2" name={t('scope2')} stackId="s" fill={colors[2]} stroke={theme === 'dark' ? '#0B1120' : '#fff'} strokeWidth={2} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer text-slate-500">Table</summary>
                    <div className="overflow-x-auto mt-2"><table className="w-full text-sm tabular-nums">
                      <thead><tr className="text-left text-slate-500"><th className="py-1 pr-4">{t('month')}</th><th className="py-1 pr-4">{t('scope1')}</th><th className="py-1">{t('scope2')}</th></tr></thead>
                      <tbody>{monthData.map((m) => <tr key={m.name} className="text-slate-800 dark:text-slate-200"><td className="py-1 pr-4">{m.name}</td><td className="py-1 pr-4">{m.scope1.toFixed(2)}</td><td className="py-1">{m.scope2.toFixed(2)}</td></tr>)}</tbody>
                    </table></div>
                  </details>
                </CardContent>
              </Card>
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardHeader className="pb-2"><CardTitle className="text-base dark:text-slate-100">{t('by_source')} ({t('tco2e')})</CardTitle></CardHeader>
                  <CardContent><BarList rows={sourceRows} total={s.totalKg} color={colors[1]} /></CardContent></Card>
                <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardHeader className="pb-2"><CardTitle className="text-base dark:text-slate-100">{t('by_site')} ({t('tco2e')})</CardTitle></CardHeader>
                  <CardContent><BarList rows={s.bySite} total={s.totalKg} color={colors[1]} /></CardContent></Card>
              </div>
              <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardHeader className="pb-2"><CardTitle className="text-base dark:text-slate-100">{t('factors_used')}</CardTitle></CardHeader>
                <CardContent><ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {s.factorsUsed.map((f) => <li key={`${f.key}-${f.region}-${f.source}`}><span className="font-semibold text-slate-800 dark:text-slate-100">{f.key}{f.region !== 'GLOBAL' ? ` (${f.region})` : ''}</span> · {f.source}{f.version !== '-' ? ` · v${f.version}` : ''}{f.needsReview && <span className="ml-2 text-xs font-semibold text-amber-700 dark:text-amber-400">{t('needs_review')}</span>}</li>)}
                </ul></CardContent></Card>
            </>
          )}
        </div>
      )}

      {tab === 'collect' && (
        <div className="space-y-4">
          {!locked && <ImportPanel inventory={inv} sites={sites} factors={factors} onImported={load} />}
          {!locked && !adding && !editing && <Button className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white" onClick={() => setAdding(true)} disabled={!sites.some((x) => x.isActive)}><Plus className="h-4 w-4 mr-2" />{t('add_activity')}</Button>}
          {!sites.some((x) => x.isActive) && <p className="text-sm text-slate-500">{t('need_site')}</p>}
          {(adding || editing) && (
            <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5">
              <ActivityForm invId={inv.id} sites={sites} factors={factors} initial={editing}
                onSaved={async () => { setAdding(false); setEditing(null); await load(); }}
                onCancel={() => { setAdding(false); setEditing(null); }} />
            </CardContent></Card>
          )}
          <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="text-left text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                <th className="px-4 py-3">{t('month')}</th><th className="px-4 py-3">{t('site')}</th><th className="px-4 py-3">{t('source')}</th>
                <th className="px-4 py-3 text-right">{t('quantity')}</th><th className="px-4 py-3 text-right">{t('result')} ({t('tco2e')})</th><th className="px-4 py-3">{t('quality')}</th><th className="px-4 py-3" />
              </tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activities.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">{months[a.month - 1]}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{siteName[a.siteId] || '—'}</td>
                    <td className="px-4 py-3 text-slate-900 dark:text-slate-100">{itemLabel(a)}<p className="text-xs text-slate-500">Scope {a.scope}{a.origin === 'ai' ? ' · AI' : ''}</p></td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap text-slate-900 dark:text-slate-100">{a.quantity.toLocaleString('en-US')} {a.unit}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-900 dark:text-slate-100">{fmtT(a.co2eKg, 3)}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">{a.dataQuality === 'measured' ? t('measured') : t('estimated')}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {a.evidenceUrl && <a href={a.evidenceUrl} target="_blank" rel="noreferrer" aria-label={t('evidence')} title={t('evidence')} className="inline-flex p-1.5 text-slate-400 hover:text-blue-600"><Paperclip className="h-4 w-4" /></a>}
                      {!locked && <>
                        <button type="button" aria-label={t('edit')} title={t('edit')} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800" onClick={() => { setAdding(false); setEditing(a); }}><Pencil className="h-4 w-4" /></button>
                        <button type="button" aria-label={t('delete')} title={t('delete')} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => removeActivity(a)}><Trash2 className="h-4 w-4" /></button>
                      </>}
                    </td>
                  </tr>
                ))}
                {!activities.length && <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">{t('no_data')}</td></tr>}
              </tbody>
            </table></div>
          </Card>
        </div>
      )}

      {tab === 'check' && (
        <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5">
          <ChecksPanel inventory={inv} locked={locked} onChanged={load} onOpenScreening={() => setTab('screening')} refreshKey={refreshKey} />
          {canManage && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <Button variant={locked ? 'outline' : 'default'} onClick={toggleLock} disabled={busy} className={cn('rounded-xl', !locked && 'bg-emerald-700 hover:bg-emerald-800 text-white')}>
                {locked ? <Unlock className="h-4 w-4 mr-2" /> : <Lock className="h-4 w-4 mr-2" />}{locked ? t('unlock') : t('lock')}
              </Button>
            </div>
          )}
        </CardContent></Card>
      )}

      {tab === 'check' && (
        <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5 space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">{t('complete_hint')}</p>
          <div className="overflow-x-auto"><table className="text-sm">
            <thead><tr><th className="pr-3 text-left font-semibold text-slate-500">{t('site')}</th>{months.map((m) => <th key={m} className="px-1 font-semibold text-xs text-slate-500">{m}</th>)}</tr></thead>
            <tbody>{s.completeness.map((row) => (
              <tr key={row.siteId}>
                <td className="pr-3 py-1 text-slate-800 dark:text-slate-200 whitespace-nowrap">{row.siteName}</td>
                {row.months.map((c) => (
                  <td key={c.month} className="px-1 py-1">
                    <span title={`${row.siteName} · ${months[c.month - 1]} · ${c.count} ${t('records')}`}
                      className={cn('block h-7 w-9 rounded-md ring-1 ring-inset text-[11px] font-semibold flex items-center justify-center tabular-nums',
                        c.hasElectricity ? 'bg-emerald-600 text-white ring-emerald-600' : c.count ? 'bg-emerald-100 text-emerald-800 ring-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:ring-emerald-800' : 'bg-white text-slate-300 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800')}>
                      {c.count || ''}
                    </span>
                  </td>
                ))}
              </tr>
            ))}</tbody>
          </table></div>
        </CardContent></Card>
      )}

      {tab === 'screening' && screening && (
        <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5 space-y-4">
          <ScreeningPanel sites={sites} value={screening} onChange={setScreening} readOnly={locked || !canManage} />
          {canManage && !locked && <div className="flex items-center gap-3 justify-end">
            {notice && <span className="text-sm text-emerald-700 dark:text-emerald-400">{notice}</span>}
            <Button onClick={saveScreening} disabled={busy} className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white">{busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{t('save_screening')}</Button>
          </div>}
        </CardContent></Card>
      )}

      {tab === 'setup' && settings && (
        <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5">
          <form onSubmit={saveSettings} className="grid gap-4 md:grid-cols-2">
            <div><label className={labelCls} htmlFor="st-name">{t('name')}</label><input id="st-name" className={field} disabled={locked || !canManage} value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} /></div>
            <div><label className={labelCls} htmlFor="st-boundary">{t('boundary')}</label>
              <select id="st-boundary" className={field} disabled={locked || !canManage} value={settings.boundary} onChange={(e) => setSettings({ ...settings, boundary: e.target.value })}>
                {['operational_control', 'financial_control', 'equity_share'].map((b) => <option key={b} value={b}>{t(b)}</option>)}
              </select></div>
            <div><label className={labelCls} htmlFor="st-by">{t('base_year')}</label><input id="st-by" type="number" className={field} disabled={locked || !canManage} value={settings.baseYear} onChange={(e) => setSettings({ ...settings, baseYear: e.target.value })} /></div>
            <div><label className={labelCls} htmlFor="st-gwp">{t('gwp')}</label><input id="st-gwp" className={field} disabled value={`IPCC ${inv.gwpSet}`} /></div>
            <div className="md:col-span-2"><label className={labelCls} htmlFor="st-byn">{t('base_year_note')}</label><input id="st-byn" className={field} disabled={locked || !canManage} value={settings.baseYearNote} onChange={(e) => setSettings({ ...settings, baseYearNote: e.target.value })} /></div>
            <div><label className={labelCls} htmlFor="st-il">{t('intensity_label')}</label><input id="st-il" className={field} placeholder={t('intensity_hint')} disabled={locked || !canManage} value={settings.intensityLabel} onChange={(e) => setSettings({ ...settings, intensityLabel: e.target.value })} /></div>
            <div><label className={labelCls} htmlFor="st-iv">{t('intensity_value')}</label><input id="st-iv" type="number" step="any" className={field} disabled={locked || !canManage} value={settings.intensityValue} onChange={(e) => setSettings({ ...settings, intensityValue: e.target.value })} /></div>
            <div className="md:col-span-2"><label className={labelCls} htmlFor="st-ver">{t('verification')}</label><input id="st-ver" className={field} placeholder={t('verification_ph')} disabled={locked || !canManage} value={settings.verification} onChange={(e) => setSettings({ ...settings, verification: e.target.value })} /></div>
            <div className="md:col-span-2"><Button type="button" variant="outline" className="rounded-xl" onClick={() => navigate('/app/carbon/sites')}>{t('open_setup')}</Button></div>
            {canManage && !locked && <div className="md:col-span-2 flex items-center gap-3 justify-end">
              {notice && <span className="text-sm text-emerald-700 dark:text-emerald-400">{notice}</span>}
              <Button type="submit" disabled={busy} className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white">{busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{t('save')}</Button>
            </div>}
          </form>
        </CardContent></Card>
      )}

      {tab === 'disclose' && (
        <div className="space-y-6">
          <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5"><ExportsPanel inventory={inv} /></CardContent></Card>
          <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5"><SendToReport inventory={inv} /></CardContent></Card>
        </div>
      )}

      {tab === 'history' && <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5"><HistoryPanel inventory={inv} refreshKey={refreshKey} /></CardContent></Card>}
    </div>
  );
};

export default CarbonInventoryPage;
