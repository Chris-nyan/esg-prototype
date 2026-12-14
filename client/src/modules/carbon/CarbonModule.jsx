import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import { Leaf, Plus, Building2, Loader2, Lock, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { carbonApi, errMsg, fmtT, COUNTRIES } from './api';
import { field, labelCls } from './styles';
import { useCarbonT } from './i18n';
import CarbonInventoryPage from './CarbonInventoryPage';
import SetupWizard from './SetupWizard';

// Carbon footprint module. Mounted at /app/carbon/* by App.jsx — the module owns everything below.
const CarbonModule = () => (
  <Routes>
    <Route index element={<CarbonHome />} />
    <Route path="sites" element={<CarbonSites />} />
    <Route path="setup" element={<SetupWizard />} />
    <Route path=":invId" element={<CarbonInventoryPage />} />
  </Routes>
);


const PageHeader = ({ title, subtitle, children }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
    <div>
      <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-3"><Leaf className="h-7 w-7 text-emerald-600" />{title}</h1>
      {subtitle && <p className="text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">{subtitle}</p>}
    </div>
    {children && <div className="flex gap-2 flex-wrap">{children}</div>}
  </div>
);

const ErrorBox = ({ children }) => children ? <p className="mt-3 text-sm text-red-600 dark:text-red-400">{children}</p> : null;

// ---------- Home: opt-in, inventories ----------
const CarbonHome = () => {
  const t = useCarbonT();
  const navigate = useNavigate();
  const [status, setStatus] = useState(null);
  const [inventories, setInventories] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const st = await carbonApi.status();
      setStatus(st);
      if (st.enabled) {
        const [inv, s] = await Promise.all([carbonApi.inventories(), carbonApi.sites()]);
        setInventories(inv); setSites(s);
      }
    } catch (err) {
      setError(errMsg(err, t('error')));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const create = async () => {
    setBusy(true); setError('');
    try {
      const inv = await carbonApi.createInventory({ year: Number(year) });
      navigate(`/app/carbon/${inv.id}`);
    } catch (err) {
      setError(errMsg(err, t('error')));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="flex h-[50vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-emerald-600" /></div>;

  if (status && !status.enabled) {
    return (
      <div className="max-w-3xl">
        <PageHeader title={t('title')} />
        <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-8">
          <p className="text-slate-700 dark:text-slate-300 mb-4">{t('not_in_plan')}</p>
          <Button onClick={() => navigate('/app/billing')} className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white">{t('upgrade')}</Button>
        </CardContent></Card>
      </div>
    );
  }

  const canManage = status?.canManage;
  const isEmpty = !sites.length && !inventories.length;

  return (
    <div className="max-w-6xl">
      <PageHeader title={t('title')} subtitle={t('subtitle')}>
        {!isEmpty && <Button variant="outline" className="rounded-xl" onClick={() => navigate('/app/carbon/sites')}><Building2 className="h-4 w-4 mr-2" />{t('manage_sites')}</Button>}
        {!isEmpty && canManage && <Button className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white" onClick={() => navigate('/app/carbon/setup')}><Plus className="h-4 w-4 mr-2" />{t('new_inventory')}</Button>}
      </PageHeader>

      {isEmpty && (
        <Card className="rounded-2xl border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20"><CardContent className="p-8">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t('optin_title')}</h2>
          <p className="text-slate-600 dark:text-slate-300 mt-2 max-w-2xl">{t('optin_body')}</p>
          <ol className="mt-5 grid gap-2 sm:grid-cols-2 max-w-3xl">
            {t('optin_steps').split('|').map((s, i) => (
              <li key={s} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                <span className="flex-none h-6 w-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>{s}
              </li>
            ))}
          </ol>
          {canManage && <Button className="mt-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white" onClick={() => navigate('/app/carbon/setup')}>{t('start')}</Button>}
        </CardContent></Card>
      )}

      {showNew && (
        <Card className="mb-6 rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5 flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="sm:w-48">
            <label className={labelCls} htmlFor="inv-year">{t('year')}</label>
            <input id="inv-year" type="number" min="2000" max="2100" className={field} value={year} onChange={(e) => setYear(e.target.value)} />
          </div>
          <Button className="h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white" onClick={create} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{t('new_inventory')}</Button>
          <Button variant="ghost" className="h-11 rounded-xl" onClick={() => setShowNew(false)}>{t('cancel')}</Button>
        </CardContent></Card>
      )}
      <ErrorBox>{error}</ErrorBox>

      {!isEmpty && (
        <>
          <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-3">{t('inventories')}</h2>
          {!inventories.length && <p className="text-slate-500 dark:text-slate-400">{sites.length ? t('no_inventories') : t('need_site')}</p>}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {inventories.map((inv) => (
              <Link key={inv.id} to={`/app/carbon/${inv.id}`} className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 hover:border-emerald-400 hover:shadow-md transition">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-slate-900 dark:text-slate-100">{inv.year}</span>
                  <span className={inv.status === 'locked' ? 'inline-flex items-center gap-1 text-xs font-semibold rounded-full px-2.5 py-1 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:ring-emerald-800/60' : 'text-xs font-semibold rounded-full px-2.5 py-1 bg-slate-100 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'}>
                    {inv.status === 'locked' && <Lock className="h-3 w-3" />}{inv.status === 'locked' ? t('locked') : t('draft')}
                  </span>
                </div>
                <p className="mt-3 text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">{fmtT(inv.scope1Kg + inv.scope2Kg)} <span className="text-base font-medium text-slate-500">{t('tco2e')}</span></p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">Scope 1 {fmtT(inv.scope1Kg)} · Scope 2 {fmtT(inv.scope2Kg)} · {inv.activityCount} {t('records')}</p>
                <span className="mt-3 inline-flex items-center text-sm font-semibold text-blue-600 group-hover:underline">{t('open')}<ChevronRight className="h-4 w-4" /></span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ---------- Sites ----------
const emptySite = { name: '', country: 'TH', address: '', gridFactor: '', gridFactorSource: '' };

const CarbonSites = () => {
  const t = useCarbonT();
  const navigate = useNavigate();
  const [sites, setSites] = useState([]);
  const [canManage, setCanManage] = useState(false);
  const [form, setForm] = useState(emptySite);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const [st, s] = await Promise.all([carbonApi.status(), carbonApi.sites()]);
    setCanManage(st.canManage); setSites(s);
  };
  useEffect(() => { load().catch((err) => setError(errMsg(err, t('error')))); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const body = { ...form, gridFactor: form.gridFactor === '' ? null : form.gridFactor };
      if (editingId) await carbonApi.updateSite(editingId, body); else await carbonApi.createSite(body);
      setForm(emptySite); setEditingId(null);
      await load();
    } catch (err) {
      setError(errMsg(err, t('error')));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (site) => {
    setError('');
    try { await carbonApi.deleteSite(site.id); await load(); } catch (err) { setError(errMsg(err, t('error'))); }
  };

  return (
    <div className="max-w-5xl">
      <PageHeader title={t('sites')}>
        <Button variant="outline" className="rounded-xl" onClick={() => navigate('/app/carbon')}>{t('back')}</Button>
      </PageHeader>

      {canManage && (
        <Card className="mb-6 rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-5">
          <form onSubmit={save} className="grid gap-3 md:grid-cols-6 items-end">
            <div className="md:col-span-2"><label className={labelCls} htmlFor="s-name">{t('site_name')}</label>
              <input id="s-name" required className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className={labelCls} htmlFor="s-country">{t('country')}</label>
              <select id="s-country" className={field} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
                {COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
              </select></div>
            <div><label className={labelCls} htmlFor="s-grid">{t('grid_factor')}</label>
              <input id="s-grid" type="number" step="0.0001" min="0" max="3" className={field} value={form.gridFactor} onChange={(e) => setForm({ ...form, gridFactor: e.target.value })} /></div>
            <div className="md:col-span-2"><label className={labelCls} htmlFor="s-src">{t('grid_source')}</label>
              <input id="s-src" className={field} value={form.gridFactorSource} onChange={(e) => setForm({ ...form, gridFactorSource: e.target.value })} /></div>
            <p className="md:col-span-4 text-xs text-slate-500 dark:text-slate-400">{t('grid_factor_hint')}</p>
            <div className="md:col-span-2 flex gap-2 justify-end">
              {editingId && <Button type="button" variant="ghost" className="rounded-xl" onClick={() => { setEditingId(null); setForm(emptySite); }}>{t('cancel')}</Button>}
              <Button type="submit" disabled={busy} className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white">{busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{editingId ? t('save') : t('add_site')}</Button>
            </div>
          </form>
          <ErrorBox>{error}</ErrorBox>
        </CardContent></Card>
      )}

      <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
              <th className="px-4 py-3">{t('site_name')}</th><th className="px-4 py-3">{t('country')}</th><th className="px-4 py-3">{t('grid_factor')}</th><th className="px-4 py-3">{t('records')}</th><th className="px-4 py-3" />
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sites.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{s.name}{!s.isActive && <span className="ml-2 text-xs text-slate-400">({t('inactive')})</span>}<span className="block text-xs font-normal text-slate-500">{t(`type_${s.siteType || 'other'}`)}{s.entity ? ` · ${s.entity.name} (${s.entity.ownershipPct}%)` : ''}</span></td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{COUNTRIES.find(([c]) => c === s.country)?.[1] || s.country}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300 tabular-nums">{s.gridFactor ?? '—'}{s.gridFactorSource && <p className="text-xs text-slate-500">{s.gridFactorSource}</p>}</td>
                  <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-300">{s.activityCount}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {canManage && <>
                      <button type="button" aria-label={t('edit')} title={t('edit')} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800" onClick={() => { setEditingId(s.id); setForm({ name: s.name, country: s.country, address: s.address || '', gridFactor: s.gridFactor ?? '', gridFactorSource: s.gridFactorSource || '' }); }}><Pencil className="h-4 w-4" /></button>
                      {s.activityCount === 0
                        ? <button type="button" aria-label={t('delete')} title={t('delete')} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => remove(s)}><Trash2 className="h-4 w-4" /></button>
                        : <button type="button" className="text-xs text-slate-500 hover:underline ml-1" onClick={() => carbonApi.updateSite(s.id, { isActive: !s.isActive }).then(load)}>{s.isActive ? t('inactive') : t('active')}</button>}
                    </>}
                  </td>
                </tr>
              ))}
              {!sites.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">{t('need_site')}</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      {sites.length > 0 && canManage && (
        <div className="mt-6"><Button className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white" onClick={() => navigate('/app/carbon')}>{t('inventories')} <ChevronRight className="h-4 w-4 ml-1" /></Button></div>
      )}
    </div>
  );
};

export default CarbonModule;
