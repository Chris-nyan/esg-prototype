import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Check, Trash2, Plus, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { carbonApi, errMsg, COUNTRIES, SITE_TYPES, BOUNDARIES } from './api';
import { field, labelCls } from './styles';
import { useCarbonT } from './i18n';
import ScreeningPanel from './ScreeningPanel';

const STEPS = ['wiz_org', 'wiz_entities', 'wiz_sites', 'wiz_screening'];

// Guided setup for a new GHG inventory (company admins): organization & boundary → entities →
// sites → source screening. Entities and sites are company-wide; screening belongs to the inventory.
const SetupWizard = () => {
  const t = useCarbonT();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [meta, setMeta] = useState(null);
  const [org, setOrg] = useState({ year: new Date().getFullYear(), baseYear: '', boundary: 'operational_control' });
  const [entities, setEntities] = useState([]);
  const [sites, setSites] = useState([]);
  const [newEntity, setNewEntity] = useState({ name: '', ownershipPct: 100 });
  const [newSite, setNewSite] = useState({ name: '', siteType: 'office', entityId: '', country: 'TH', gridFactor: '', gridFactorSource: '' });
  const [screening, setScreening] = useState({ sites: {}, scope3: {} });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadOrgData = async () => {
    const [m, e, s] = await Promise.all([carbonApi.meta(), carbonApi.entities(), carbonApi.sites()]);
    setMeta(m); setEntities(e); setSites(s);
    return { m, s };
  };
  useEffect(() => { loadOrgData().catch((err) => setError(errMsg(err, t('error')))); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Pre-tick sources from each site's type when entering screening (keeps earlier choices).
  const goScreening = () => {
    setScreening((cur) => {
      const next = { ...cur, sites: { ...cur.sites } };
      sites.filter((s) => s.isActive).forEach((s) => { if (!next.sites[s.id]) next.sites[s.id] = [...(meta?.siteTypes[s.siteType] || ['electricity'])]; });
      return next;
    });
    setStep(3);
  };

  const run = async (fn) => {
    setBusy(true); setError('');
    try { await fn(); } catch (err) { setError(errMsg(err, t('error'))); } finally { setBusy(false); }
  };

  const addEntity = () => run(async () => {
    await carbonApi.createEntity(newEntity);
    setNewEntity({ name: '', ownershipPct: 100 });
    setEntities(await carbonApi.entities());
  });
  const removeEntity = (id) => run(async () => { await carbonApi.deleteEntity(id); await loadOrgData(); });
  const addSite = () => run(async () => {
    await carbonApi.createSite({ ...newSite, entityId: newSite.entityId || null, gridFactor: newSite.gridFactor === '' ? null : newSite.gridFactor });
    setNewSite({ name: '', siteType: newSite.siteType, entityId: '', country: 'TH', gridFactor: '', gridFactorSource: '' });
    setSites(await carbonApi.sites());
  });
  const updateSite = (id, patch) => run(async () => { await carbonApi.updateSite(id, patch); setSites(await carbonApi.sites()); });

  const finish = () => run(async () => {
    const inv = await carbonApi.createInventory({ year: Number(org.year), baseYear: org.baseYear === '' ? null : Number(org.baseYear), boundary: org.boundary });
    await carbonApi.saveScreening(inv.id, screening);
    navigate(`/app/carbon/${inv.id}?tab=collect`);
  });

  const canNext = [
    () => Number(org.year) >= 2000,
    () => true,
    () => sites.some((s) => s.isActive),
    () => true,
  ][step]();

  return (
    <div className="max-w-5xl">
      <button type="button" onClick={() => navigate('/app/carbon')} className="text-sm text-slate-500 hover:text-blue-600 inline-flex items-center gap-1"><ArrowLeft className="h-4 w-4" />{t('title')}</button>
      <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-1">{t('wiz_title')}</h1>

      {/* Progress */}
      <ol className="mt-5 mb-6 grid grid-cols-2 sm:grid-cols-4 gap-2" aria-label={t('wiz_title')}>
        {STEPS.map((k, i) => (
          <li key={k} aria-current={i === step ? 'step' : undefined}
            className={cn('flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold',
              i === step ? 'bg-emerald-700 text-white' : i < step ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-white text-slate-500 border border-slate-200 dark:bg-slate-900 dark:border-slate-800')}>
            <span className={cn('h-6 w-6 flex-none rounded-full flex items-center justify-center text-xs', i === step ? 'bg-white/20' : i < step ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800')}>
              {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className="truncate">{t(k)}</span>
          </li>
        ))}
      </ol>

      <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800"><CardContent className="p-6 space-y-5">
        {step === 0 && (
          <>
            <p className="text-slate-600 dark:text-slate-300">{t('wiz_org_help')}</p>
            <div className="grid gap-4 sm:grid-cols-2 max-w-xl">
              <div><label className={labelCls} htmlFor="w-year">{t('year')}</label>
                <input id="w-year" type="number" min="2000" max="2100" className={field} value={org.year} onChange={(e) => setOrg({ ...org, year: e.target.value })} /></div>
              <div><label className={labelCls} htmlFor="w-base">{t('base_year')}</label>
                <input id="w-base" type="number" min="1990" max="2100" className={field} placeholder={String(org.year)} value={org.baseYear} onChange={(e) => setOrg({ ...org, baseYear: e.target.value })} />
                <p className="text-xs text-slate-500 mt-1">{t('base_year_help')}</p></div>
            </div>
            <fieldset>
              <legend className={labelCls}>{t('boundary')}</legend>
              <div className="grid gap-3 md:grid-cols-3">
                {BOUNDARIES.map((b) => (
                  <label key={b} className={cn('cursor-pointer rounded-xl border p-4 transition-colors', org.boundary === b ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-900/20' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50')}>
                    <input type="radio" name="boundary" value={b} checked={org.boundary === b} onChange={() => setOrg({ ...org, boundary: b })} className="sr-only" />
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{t(b)}</span>
                    <span className="block text-sm text-slate-600 dark:text-slate-400 mt-1">{t(`boundary_${b}`)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}

        {step === 1 && (
          <>
            <p className="text-slate-600 dark:text-slate-300">{t('entities_help')}</p>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
              {entities.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex-1 font-medium text-slate-900 dark:text-slate-100">{e.name}</span>
                  <span className="text-sm tabular-nums text-slate-600 dark:text-slate-300">{e.ownershipPct}%</span>
                  <button type="button" aria-label={t('delete')} onClick={() => removeEntity(e.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
              {!entities.length && <li className="px-4 py-3 text-sm text-slate-500">{t('no_entity')}</li>}
            </ul>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] items-end">
              <div><label className={labelCls} htmlFor="w-ename">{t('entity_name')}</label><input id="w-ename" className={field} value={newEntity.name} onChange={(e) => setNewEntity({ ...newEntity, name: e.target.value })} /></div>
              <div><label className={labelCls} htmlFor="w-own">{t('ownership')}</label><input id="w-own" type="number" min="0" max="100" className={field} value={newEntity.ownershipPct} onChange={(e) => setNewEntity({ ...newEntity, ownershipPct: e.target.value })} /></div>
              <Button type="button" variant="outline" className="h-11 rounded-xl" disabled={busy || !newEntity.name.trim()} onClick={addEntity}><Plus className="h-4 w-4 mr-1" />{t('add_entity')}</Button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-slate-600 dark:text-slate-300">{t('sites_help')}</p>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
              {sites.filter((s) => s.isActive).map((s) => (
                <li key={s.id} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_13rem] items-center px-4 py-3">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{s.name}<span className="block text-xs text-slate-500">{COUNTRIES.find(([c]) => c === s.country)?.[1] || s.country}</span></span>
                  <select aria-label={t('site_type')} className={field} value={s.siteType || 'other'} onChange={(e) => updateSite(s.id, { siteType: e.target.value })}>
                    {SITE_TYPES.map((x) => <option key={x} value={x}>{t(`type_${x}`)}</option>)}
                  </select>
                  <select aria-label={t('entity')} className={field} value={s.entityId || ''} onChange={(e) => updateSite(s.id, { entityId: e.target.value || null })}>
                    <option value="">{t('no_entity')}</option>
                    {entities.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </li>
              ))}
            </ul>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
              <div className="lg:col-span-2"><label className={labelCls} htmlFor="w-sname">{t('site_name')}</label><input id="w-sname" className={field} value={newSite.name} onChange={(e) => setNewSite({ ...newSite, name: e.target.value })} /></div>
              <div><label className={labelCls} htmlFor="w-stype">{t('site_type')}</label>
                <select id="w-stype" className={field} value={newSite.siteType} onChange={(e) => setNewSite({ ...newSite, siteType: e.target.value })}>{SITE_TYPES.map((x) => <option key={x} value={x}>{t(`type_${x}`)}</option>)}</select></div>
              <div><label className={labelCls} htmlFor="w-scountry">{t('country')}</label>
                <select id="w-scountry" className={field} value={newSite.country} onChange={(e) => setNewSite({ ...newSite, country: e.target.value })}>{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></div>
              {entities.length > 0 && <div><label className={labelCls} htmlFor="w-sent">{t('entity')}</label>
                <select id="w-sent" className={field} value={newSite.entityId} onChange={(e) => setNewSite({ ...newSite, entityId: e.target.value })}><option value="">{t('no_entity')}</option>{entities.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></div>}
              {newSite.country !== 'TH' && <>
                <div><label className={labelCls} htmlFor="w-sgrid">{t('grid_factor')}</label><input id="w-sgrid" type="number" step="0.0001" min="0" max="3" className={field} value={newSite.gridFactor} onChange={(e) => setNewSite({ ...newSite, gridFactor: e.target.value })} /></div>
                <div className="lg:col-span-2"><label className={labelCls} htmlFor="w-ssrc">{t('grid_source')}</label><input id="w-ssrc" className={field} value={newSite.gridFactorSource} onChange={(e) => setNewSite({ ...newSite, gridFactorSource: e.target.value })} /></div>
              </>}
              <Button type="button" variant="outline" className="h-11 rounded-xl" disabled={busy || !newSite.name.trim()} onClick={addSite}><Plus className="h-4 w-4 mr-1" />{t('add_site')}</Button>
            </div>
          </>
        )}

        {step === 3 && <ScreeningPanel sites={sites} value={screening} onChange={setScreening} />}

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="ghost" className="rounded-xl" disabled={step === 0 || busy} onClick={() => setStep(step - 1)}>{t('wiz_back')}</Button>
          {step < 3
            ? <Button type="button" className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white" disabled={!canNext || busy} onClick={() => (step === 2 ? goScreening() : setStep(step + 1))}>{t('wiz_next')}</Button>
            : <Button type="button" className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white" disabled={busy} onClick={finish}>{busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{t('wiz_finish')}</Button>}
        </div>
      </CardContent></Card>
    </div>
  );
};

export default SetupWizard;
