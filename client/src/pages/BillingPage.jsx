import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle2, AlertTriangle, Loader2, ExternalLink, Sparkles, QrCode, Clock, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslate } from '@/hooks/useTranslate';
import { cn } from '@/lib/utils';

const API = import.meta.env.VITE_API_URL;
const n = (x) => Number(x || 0).toLocaleString('en-US');
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? String(v[k]) : m));
const money = (amount, currency) => (currency === 'thb' ? `฿${n(amount)}` : `$${n(amount)}`);

// Plans + credits. Paid plans are bought through Stripe Checkout (card) or an emailed invoice
// (PromptPay/card, THB). Changing an active plan goes through the Stripe Customer Portal.
const BillingPage = () => {
  const t = useTranslate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [billing, setBilling] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [history, setHistory] = useState([]);
  const [currency, setCurrency] = useState('thb');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const checkoutStatus = searchParams.get('status');

  const fetchAll = async () => {
    try {
      const [st, plans, hist] = await Promise.all([
        axios.get(`${API}/api/billing/status`),
        axios.get(`${API}/api/billing/plans`),
        axios.get(`${API}/api/credits/history`).catch(() => ({ data: [] })),
      ]);
      setBilling(st.data); setCatalog(plans.data); setHistory(hist.data);
      window.dispatchEvent(new Event('billing-updated'));
    } catch (err) {
      setError(err.response?.data?.error || t('billing.load_error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    if (checkoutStatus === 'success') { // the webhook can land a few seconds after Stripe redirects back
      const timer = setInterval(fetchAll, 3000);
      const stop = setTimeout(() => clearInterval(timer), 15000);
      return () => { clearInterval(timer); clearTimeout(stop); };
    }
    return undefined;
  }, [checkoutStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  const redirectTo = async (endpoint, body, key) => {
    setBusy(key); setError('');
    try {
      const res = await axios.post(`${API}/api/billing/${endpoint}`, body);
      window.location.href = res.data.url;
    } catch (err) {
      setError(err.response?.data?.error || t('billing.redirect_error'));
      setBusy(null);
    }
  };

  const cancelPending = async () => {
    if (!window.confirm(t('billing.cancel_pending_confirm'))) return;
    setBusy('cancel'); setError('');
    try { await axios.post(`${API}/api/billing/cancel-pending`); await fetchAll(); } catch (err) { setError(err.response?.data?.error || t('billing.redirect_error')); } finally { setBusy(null); }
  };

  if (loading) return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;

  const cr = billing?.credits;
  const isActive = billing?.isActive;
  const canManage = billing?.canManage;
  const pct = cr && cr.allowance ? Math.min(100, Math.round((cr.balance / cr.allowance) * 100)) : 0;
  const costs = catalog?.costs;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t('billing.title')}</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">{t('billing.subtitle')}</p>
        </div>
        {canManage && billing?.hasBillingAccount && (
          <Button variant="outline" className="rounded-xl" disabled={busy !== null} onClick={() => redirectTo('portal', {}, 'portal')}>
            {busy === 'portal' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ExternalLink className="h-4 w-4 mr-2" />}{t('billing.manage')}
          </Button>
        )}
      </div>

      {checkoutStatus === 'success' && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/20 dark:border-emerald-800/50 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 mt-0.5 shrink-0" /><p className="text-sm">{isActive ? t('billing.success_active') : t('billing.success_pending')}</p>
          <button className="ml-auto text-xs underline" onClick={() => setSearchParams({})}>{t('billing.dismiss')}</button>
        </div>
      )}
      {checkoutStatus === 'cancelled' && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300">
          <p className="text-sm">{t('billing.cancelled')}</p><button className="ml-auto text-xs underline" onClick={() => setSearchParams({})}>{t('billing.dismiss')}</button>
        </div>
      )}
      {error && <div className="flex items-start gap-3 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 dark:bg-red-900/20 dark:border-red-800/50 dark:text-red-400"><AlertTriangle className="h-5 w-5 mt-0.5 shrink-0" /><p className="text-sm">{error}</p></div>}
      {billing && !billing.billingConfigured && <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:border-amber-800/50 dark:text-amber-300 text-sm">{t('billing.not_configured')}</div>}

      {/* Credits */}
      {cr && (
        <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800">
          <CardContent className="p-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{t('credits.current')}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">{cr.planName}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{fill(t('credits.limits'), cr.limits)}</p>
              {cr.complimentaryUntil && <p className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">{fill(t('credits.complimentary'), { plan: cr.planName, date: new Date(cr.complimentaryUntil).toLocaleDateString() })}</p>}
              {billing.currentPeriodEnd && isActive && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{billing.cancelAtPeriodEnd ? t('billing.ends_on') : t('billing.renews_on')} {new Date(billing.currentPeriodEnd).toLocaleDateString()}</p>}
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-emerald-600" />{t('credits.balance')}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{cr.recurring ? fill(t('credits.of_allowance'), { n: n(cr.allowance) }) : t('credits.one_time')}</p>
              </div>
              <p className="text-4xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-1">{n(cr.balance)}</p>
              <div className="h-2.5 mt-3 rounded-full bg-emerald-100 dark:bg-emerald-950 overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t('credits.balance')}>
                <div className={cn('h-full rounded-full', pct > 25 ? 'bg-emerald-600' : pct > 10 ? 'bg-amber-500' : 'bg-red-500')} style={{ width: `${pct}%` }} />
              </div>
              {cr.recurring && cr.periodEnd && <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{fill(t('credits.resets'), { date: new Date(cr.periodEnd).toLocaleDateString() })}</p>}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending invoice (self-serve pay-by-invoice) */}
      {billing?.pendingInvoiceUrl && (
        <Card className="rounded-2xl border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-900/10"><CardContent className="p-6 flex flex-col sm:flex-row sm:items-center gap-4">
          <Clock className="h-6 w-6 text-amber-600 shrink-0" />
          <div className="flex-1"><p className="font-semibold text-slate-900 dark:text-slate-100">{t('billing.awaiting_payment')}</p><p className="text-sm text-slate-600 dark:text-slate-400">{t('billing.awaiting_payment_hint')}</p></div>
          <div className="flex gap-2">
            <Button asChild className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"><a href={billing.pendingInvoiceUrl}><QrCode className="h-4 w-4 mr-2" />{t('billing.open_invoice')}</a></Button>
            {canManage && <Button variant="outline" className="rounded-xl" disabled={busy !== null} onClick={cancelPending}>{busy === 'cancel' && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{t('billing.cancel_pending')}</Button>}
          </div>
        </CardContent></Card>
      )}
      {!canManage && <p className="text-sm text-slate-500 dark:text-slate-400">{t('billing.admin_only')}</p>}

      {/* Plans */}
      {catalog && (
        <div className="space-y-3">
          <div className="flex items-center justify-end gap-2" role="radiogroup" aria-label={t('credits.currency')}>
            <span className="text-sm text-slate-500 dark:text-slate-400">{t('credits.currency')}</span>
            {['thb', 'usd'].map((c) => (
              <button key={c} type="button" role="radio" aria-checked={currency === c} onClick={() => setCurrency(c)}
                className={cn('h-9 px-3 rounded-lg text-sm font-semibold', currency === c ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800')}>
                {c.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {catalog.plans.map((p) => {
              const current = cr?.planKey === p.key;
              const paid = p.purchasable;
              return (
                <Card key={p.key} className={cn('rounded-2xl flex flex-col dark:bg-[#0B1120] dark:border-slate-800', p.key === 'standard' && 'ring-2 ring-[#5EA36A]')}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-slate-900 dark:text-slate-100">{p.name}</CardTitle>
                      {current && <span className="text-xs font-semibold rounded-full px-2.5 py-1 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:ring-emerald-800/60">{t('credits.current')}</span>}
                    </div>
                    <p className="mt-1"><span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">{p.monthly[currency] ? money(p.monthly[currency], currency) : t('credits.free_forever')}</span>{p.monthly[currency] > 0 && <span className="text-slate-500 dark:text-slate-400"> {t('credits.per_month')}</span>}</p>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{fill(t(p.creditsRecurring ? 'credits.credits_month' : 'credits.credits_once'), { n: n(p.credits) })}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{fill(t('credits.limits'), p.limits)}</p>
                  </CardHeader>
                  <CardContent className="flex flex-col flex-1 gap-4">
                    <ul className="space-y-2 flex-1">
                      {p.features.map((f) => <li key={f} className="flex gap-2 text-sm text-slate-600 dark:text-slate-300"><CheckCircle2 className="h-4 w-4 mt-0.5 text-emerald-500 shrink-0" />{f}</li>)}
                    </ul>
                    {paid && !isActive && !billing?.pendingInvoiceUrl && (
                      <>
                        <Button className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white" disabled={!canManage || !billing?.billingConfigured || busy !== null}
                          onClick={() => redirectTo('checkout', { planKey: p.key, currency }, `card-${p.key}`)}>
                          {busy === `card-${p.key}` ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CreditCard className="h-4 w-4 mr-2" />}{t('billing.subscribe')}
                        </Button>
                        <Button variant="outline" className="rounded-xl" disabled={!canManage || !billing?.billingConfigured || busy !== null}
                          onClick={() => redirectTo('invoice-checkout', { planKey: p.key, currency }, `inv-${p.key}`)}>
                          {busy === `inv-${p.key}` ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <QrCode className="h-4 w-4 mr-2" />}{t('billing.pay_by_invoice')}
                        </Button>
                        <p className="text-xs text-slate-500 dark:text-slate-400 text-center -mt-2">{t('billing.pay_by_invoice_hint')}</p>
                      </>
                    )}
                    {paid && isActive && !current && canManage && (
                      <Button variant="outline" className="rounded-xl" disabled={busy !== null} onClick={() => redirectTo('portal', {}, 'portal')}>{t('billing.manage')}</Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Costs */}
      {costs && (
        <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800">
          <CardHeader className="pb-2"><CardTitle className="text-base text-slate-900 dark:text-slate-100">{t('credits.costs_title')}</CardTitle></CardHeader>
          <CardContent>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {[
                [fill(t('credits.cost_snapshot'), { rows: n(costs.snapshot.includedRows) }), costs.snapshot.base],
                [fill(t('credits.cost_report'), { rows: n(costs.report.includedRows) }), costs.report.base],
                [fill(t('credits.cost_advanced'), { rows: n(costs.advanced_pack.includedRows) }), costs.advanced_pack.base],
                [t('credits.cost_ai'), costs.aiRevision],
              ].map(([label, cost]) => (
                <li key={label} className="flex items-center justify-between gap-4 py-2.5"><span className="text-slate-700 dark:text-slate-300">{label}</span><span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">{n(cost)}</span></li>
              ))}
            </ul>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">{fill(t('credits.cost_extra'), { cost: n(costs.perExtraRows), rows: n(costs.extraRowsBlock) })} · {t('credits.cost_free')}</p>
          </CardContent>
        </Card>
      )}

      {/* History */}
      <Card className="rounded-2xl dark:bg-[#0B1120] dark:border-slate-800">
        <CardHeader className="pb-2"><CardTitle className="text-base text-slate-900 dark:text-slate-100">{t('credits.history')}</CardTitle></CardHeader>
        <CardContent>
          {!history.length ? <p className="text-sm text-slate-500 dark:text-slate-400">{t('credits.no_history')}</p> : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 pr-4 whitespace-nowrap text-slate-500 dark:text-slate-400">{new Date(h.createdAt).toLocaleDateString()}</td>
                    <td className="py-2 pr-4 text-slate-800 dark:text-slate-200">{h.reason}</td>
                    <td className={cn('py-2 pr-4 text-right tabular-nums font-semibold whitespace-nowrap', h.delta > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100')}>{h.delta > 0 ? '+' : ''}{n(h.delta)}</td>
                    <td className="py-2 text-right tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">{n(h.balanceAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default BillingPage;
