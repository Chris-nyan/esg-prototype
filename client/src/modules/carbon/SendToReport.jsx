import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Loader2, Send, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import topicRaw from '@/data/new_topic.json';
import { carbonApi, errMsg } from './api';
import { field, labelCls } from './styles';
import { useCarbonT } from './i18n';

const API = import.meta.env.VITE_API_URL;

// The report wizard stores one GRI disclosure as its questions' answers joined by "\n\n", in the
// question order of client/src/data/new_topic.json. We rebuild that order here (read-only) so the
// module can merge into it through the existing POST /api/reports/:id/responses endpoint.
const questionOrder = (disclosureId) => {
  const order = [];
  for (const row of topicRaw) {
    if (row.id !== disclosureId) continue;
    const label = row.question || row.id;
    if (!order.includes(label)) order.push(label);
  }
  return order;
};

const SendToReport = ({ inventory }) => {
  const t = useCarbonT();
  const [reports, setReports] = useState(null);
  const [reportId, setReportId] = useState('');
  const [gri, setGri] = useState(null);
  const [existing, setExisting] = useState([]);
  const [overwrite, setOverwrite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const locked = inventory.status === 'locked';

  useEffect(() => {
    axios.get(`${API}/api/reports`).then(({ data }) => {
      const list = (Array.isArray(data) ? data : data.reports || []).filter((r) => String(r.framework).toLowerCase() === 'gri');
      setReports(list);
      if (list[0]) setReportId(list[0].id);
    }).catch(() => setReports([]));
  }, []);

  useEffect(() => {
    if (!locked) return;
    carbonApi.gri305(inventory.id).then(setGri).catch((err) => setMsg({ type: 'err', text: errMsg(err, t('error')) }));
  }, [inventory.id, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const order = useMemo(() => (gri ? questionOrder(gri.disclosureId) : []), [gri]);

  // Current answers of the chosen report for GRI 305, split back into per-question parts.
  useEffect(() => {
    if (!reportId || !gri) return;
    axios.get(`${API}/api/reports/${reportId}/full`).then(({ data }) => {
      const resp = (data.responses || []).find((r) => r.disclosureId === gri.disclosureId);
      setExisting(resp?.answer ? resp.answer.split('\n\n') : []);
    }).catch(() => setExisting([]));
  }, [reportId, gri]);

  const plan = useMemo(() => {
    if (!gri) return [];
    const byLower = Object.fromEntries(Object.entries(gri.answers).map(([k, v]) => [k.toLowerCase(), v]));
    return order.map((q, i) => {
      const ours = byLower[q.toLowerCase()];
      const current = (existing[i] || '').trim();
      return { i, q, ours, current, action: !ours ? 'none' : (!current || overwrite) ? 'fill' : 'keep' };
    });
  }, [gri, order, existing, overwrite]);

  const send = async () => {
    setBusy(true); setMsg({ type: '', text: '' });
    try {
      const parts = order.map((_, i) => existing[i] || '');
      plan.forEach((p) => { if (p.action === 'fill') parts[p.i] = p.ours; });
      await axios.post(`${API}/api/reports/${reportId}/responses`, { disclosureId: gri.disclosureId, answer: parts.join('\n\n'), isCompleted: true });
      setExisting(parts);
      setMsg({ type: 'ok', text: t('sent') });
    } catch (err) {
      setMsg({ type: 'err', text: errMsg(err, t('error')) });
    } finally {
      setBusy(false);
    }
  };

  if (!locked) return <p className="text-slate-600 dark:text-slate-300 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-600" />{t('need_lock')}</p>;
  if (reports === null || !gri) return msg.text ? <p className="text-sm text-red-600">{msg.text}</p> : <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />;
  if (!reports.length) return <p className="text-slate-600 dark:text-slate-300">{t('no_reports')} <Link to="/app/reports" className="text-blue-600 hover:underline">→</Link></p>;

  const target = plan.filter((p) => p.ours);
  const chosen = reports.find((r) => r.id === reportId);

  return (
    <div className="space-y-4">
      <p className="text-slate-600 dark:text-slate-300 max-w-3xl">{t('report_intro')}</p>
      {gri.needsReview && <p className="text-sm text-amber-700 dark:text-amber-400 flex items-center gap-2"><AlertTriangle className="h-4 w-4" />{t('review_warning')}</p>}
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="sm:w-96"><label className={labelCls} htmlFor="r-pick">{t('choose_report')}</label>
          <select id="r-pick" className={field} value={reportId} onChange={(e) => setReportId(e.target.value)}>
            {reports.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select></div>
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 h-11">
          <input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} className="h-4 w-4 accent-emerald-600" />{t('overwrite')}
        </label>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-2 text-xs font-semibold text-slate-500 bg-slate-50 dark:bg-slate-900/50">{t('preview')} · GRI 305</div>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {target.map((p) => (
            <li key={p.i} className="px-4 py-3 grid gap-1 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] md:gap-4 text-sm">
              <span className="text-slate-500 dark:text-slate-400">{p.q}</span>
              <span className="text-slate-900 dark:text-slate-100">{p.action === 'fill' ? p.ours : p.current}</span>
              <span className={p.action === 'fill' ? 'text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap' : 'text-xs font-semibold text-slate-500 whitespace-nowrap'}>{p.action === 'fill' ? t('filled') : t('kept')}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={send} disabled={busy || !reportId || !target.some((p) => p.action === 'fill')} className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white">
          {busy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}{busy ? t('sending') : t('send')}
        </Button>
        {msg.type === 'ok' && chosen && (
          <span className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2"><CheckCircle2 className="h-4 w-4" />{msg.text}
            <Link className="text-blue-600 hover:underline" to={`/app/report/${chosen.id}/gri/setup/select-disclosures`}>{t('open_report')}</Link></span>
        )}
        {msg.type === 'err' && <span className="text-sm text-red-600 dark:text-red-400">{msg.text}</span>}
      </div>
    </div>
  );
};

export default SendToReport;
