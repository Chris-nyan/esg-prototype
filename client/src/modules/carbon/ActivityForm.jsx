import React, { useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { Loader2, Sparkles, Paperclip, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { carbonApi, errMsg, uploadEvidence, SOURCE_TYPES } from './api';
import { field, labelCls } from './styles';
import { useCarbonT } from './i18n';

const KIND = { stationary_fuel: 'fuel', mobile_fuel: 'fuel', refrigerant: 'refrigerant', electricity: 'grid' };
const AI_PROMPT = `Read this utility bill, fuel receipt, fuel card statement or refrigerant service report and return ONLY a JSON object:
{"type": one of "electricity","diesel","gasoline","lpg","natural_gas","fuel_oil","refrigerant",
 "quantity": number (total consumed or refilled, no thousands separators),
 "unit": one of "kWh","MWh","L","m3","kg","t","GJ","MMBtu",
 "month": billing month as a number 1-12,
 "refrigerant": refrigerant name like "R-410A" if type is refrigerant, else null}`;

// Add or edit one activity record. `initial` = existing record when editing.
const ActivityForm = ({ invId, sites, factors, initial, onSaved, onCancel }) => {
  const t = useCarbonT();
  const fileRef = useRef(null);
  const aiRef = useRef(null);
  const [form, setForm] = useState(() => ({
    siteId: initial?.siteId || sites.find((s) => s.isActive)?.id || '',
    month: initial?.month || new Date().getMonth() + 1,
    sourceType: initial?.sourceType || 'electricity',
    itemKey: initial?.itemKey || '',
    quantity: initial?.quantity ?? '',
    unit: initial?.unit || 'kWh',
    dataQuality: initial?.dataQuality || 'measured',
    origin: initial?.origin || 'manual',
    note: initial?.note || '',
    evidenceUrl: initial?.evidenceUrl || null,
  }));
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const months = t('months_short').split('|');

  const items = useMemo(() => factors.filter((f) => f.kind === KIND[form.sourceType] && (f.kind !== 'grid')), [factors, form.sourceType]);
  const unitsFor = (sourceType, itemKey) => {
    if (sourceType === 'electricity') return ['kWh', 'MWh'];
    if (sourceType === 'refrigerant') return ['kg'];
    return factors.find((f) => f.key === itemKey && f.kind === 'fuel')?.units || ['L'];
  };
  const units = unitsFor(form.sourceType, form.itemKey);

  const setSource = (sourceType) => {
    const firstItem = sourceType === 'electricity' ? '' : factors.find((f) => f.kind === KIND[sourceType])?.key || '';
    setForm({ ...form, sourceType, itemKey: firstItem, unit: unitsFor(sourceType, firstItem)[0] });
  };
  const setItem = (itemKey) => setForm({ ...form, itemKey, unit: unitsFor(form.sourceType, itemKey)[0] });

  const readWithAi = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAiBusy(true); setMsg({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.append('document', file);
      fd.append('prompt', AI_PROMPT);
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL}/api/extract`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const type = String(data.type || '').toLowerCase();
      if (!type || data.quantity == null) throw new Error('no data');
      const sourceType = type === 'electricity' ? 'electricity' : type === 'refrigerant' ? 'refrigerant' : 'stationary_fuel';
      const itemKey = sourceType === 'electricity' ? '' : sourceType === 'refrigerant' ? (factors.find((f) => f.key.toLowerCase() === String(data.refrigerant || '').toLowerCase())?.key || 'R-410A') : type;
      const allowed = unitsFor(sourceType, itemKey);
      setForm((f) => ({
        ...f, sourceType, itemKey,
        quantity: Number(String(data.quantity).replace(/,/g, '')),
        unit: allowed.includes(data.unit) ? data.unit : allowed[0],
        month: Number(data.month) >= 1 && Number(data.month) <= 12 ? Number(data.month) : f.month,
        origin: 'ai',
      }));
      try { const url = await uploadEvidence(file); setForm((f) => ({ ...f, evidenceUrl: url })); } catch { /* evidence optional */ }
      setMsg({ type: 'ok', text: t('ai_done') });
    } catch {
      setMsg({ type: 'err', text: t('ai_failed') });
    } finally {
      setAiBusy(false);
    }
  };

  const attach = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { const url = await uploadEvidence(file); setForm((f) => ({ ...f, evidenceUrl: url })); } catch (err) { setMsg({ type: 'err', text: err.message }); } finally { setBusy(false); }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg({ type: '', text: '' });
    try {
      const body = { ...form, quantity: Number(form.quantity) };
      const saved = initial ? await carbonApi.updateActivity(initial.id, body) : await carbonApi.createActivity(invId, body);
      onSaved(saved);
    } catch (err) {
      setMsg({ type: 'err', text: errMsg(err, t('error')) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-3" noValidate>
      {!initial && (
        <div className="flex flex-wrap items-center gap-2">
          <input ref={aiRef} type="file" accept="application/pdf" className="hidden" onChange={readWithAi} />
          <Button type="button" variant="outline" className="rounded-xl" disabled={aiBusy} onClick={() => aiRef.current?.click()}>
            {aiBusy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2 text-emerald-600" />}{aiBusy ? t('ai_reading') : t('ai_read')}
          </Button>
          <span className="text-xs text-slate-500 dark:text-slate-400">PDF</span>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div><label className={labelCls} htmlFor="a-site">{t('site')}</label>
          <select id="a-site" className={field} value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })}>
            {sites.filter((s) => s.isActive || s.id === form.siteId).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></div>
        <div><label className={labelCls} htmlFor="a-month">{t('month')}</label>
          <select id="a-month" className={field} value={form.month} onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}>
            {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select></div>
        <div className="lg:col-span-2"><label className={labelCls} htmlFor="a-src">{t('source')}</label>
          <select id="a-src" className={field} value={form.sourceType} onChange={(e) => setSource(e.target.value)}>
            {SOURCE_TYPES.map((s) => <option key={s} value={s}>{t(`src_${s}`)}</option>)}
          </select></div>
        {form.sourceType !== 'electricity' && (
          <div><label className={labelCls} htmlFor="a-item">{t('item')}</label>
            <select id="a-item" className={field} value={form.itemKey} onChange={(e) => setItem(e.target.value)}>
              <option value="" disabled>—</option>
              {items.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select></div>
        )}
        <div><label className={labelCls} htmlFor="a-qty">{t('quantity')}</label>
          <input id="a-qty" type="number" min="0" step="any" inputMode="decimal" className={`${field} tabular-nums`} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
        <div><label className={labelCls} htmlFor="a-unit">{t('unit')}</label>
          <select id="a-unit" className={field} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
            {units.map((u) => <option key={u} value={u}>{u}</option>)}
          </select></div>
        <div><label className={labelCls} htmlFor="a-q">{t('quality')}</label>
          <select id="a-q" className={field} value={form.dataQuality} onChange={(e) => setForm({ ...form, dataQuality: e.target.value })}>
            <option value="measured">{t('measured')}</option><option value="estimated">{t('estimated')}</option>
          </select></div>
        <div className="sm:col-span-2 lg:col-span-3"><label className={labelCls} htmlFor="a-note">{t('note')}</label>
          <input id="a-note" className={field} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
        <div><span className={labelCls}>{t('evidence')}</span>
          <input ref={fileRef} type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="hidden" onChange={attach} />
          <Button type="button" variant="outline" className="h-11 w-full rounded-xl" onClick={() => fileRef.current?.click()}>
            {form.evidenceUrl ? <><Check className="h-4 w-4 mr-2 text-emerald-600" />{t('attached')}</> : <><Paperclip className="h-4 w-4 mr-2" />{t('attach')}</>}
          </Button></div>
      </div>
      {msg.text && <p className={msg.type === 'err' ? 'text-sm text-red-600 dark:text-red-400' : 'text-sm text-emerald-700 dark:text-emerald-400'}>{msg.text}</p>}
      <div className="flex gap-2 justify-end">
        {onCancel && <Button type="button" variant="ghost" className="rounded-xl" onClick={onCancel}>{t('cancel')}</Button>}
        <Button type="submit" disabled={busy || !form.siteId || form.quantity === '' || (form.sourceType !== 'electricity' && !form.itemKey)} className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white">
          {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{initial ? t('save') : t('add_activity')}
        </Button>
      </div>
    </form>
  );
};

export default ActivityForm;
