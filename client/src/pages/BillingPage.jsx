import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { CreditCard, CheckCircle2, AlertTriangle, Loader2, ExternalLink, Sparkles, QrCode, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useTranslate } from '@/hooks/useTranslate';
import { cn } from '@/lib/utils';

const API = import.meta.env.VITE_API_URL;

const statusStyles = {
  active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  trialing: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  free_trial: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  past_due: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  incomplete: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
};

const BillingPage = () => {
  const t = useTranslate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [billing, setBilling] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null); // planKey or 'portal'
  const [error, setError] = useState('');

  const checkoutStatus = searchParams.get('status');

  const fetchStatus = async () => {
    try {
      const res = await axios.get(`${API}/api/billing/status`);
      setBilling(res.data);
      window.dispatchEvent(new Event('billing-updated'));
    } catch (err) {
      setError(err.response?.data?.error || t('billing.load_error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    // Webhooks can land a few seconds after Stripe redirects back; poll briefly.
    if (checkoutStatus === 'success') {
      const timer = setInterval(fetchStatus, 3000);
      const stop = setTimeout(() => clearInterval(timer), 15000);
      return () => { clearInterval(timer); clearTimeout(stop); };
    }
  }, [checkoutStatus]);

  const redirectTo = async (endpoint, body, key) => {
    setBusy(key);
    setError('');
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
    setBusy('cancel');
    setError('');
    try {
      await axios.post(`${API}/api/billing/cancel-pending`);
      await fetchStatus();
    } catch (err) {
      setError(err.response?.data?.error || t('billing.redirect_error'));
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const isActive = billing?.isActive;
  const onTrial = Boolean(billing?.onTrial);
  // App-managed trial has no Stripe status: show it as its own state.
  const status = onTrial ? 'free_trial' : billing?.trialExpired ? 'trial_expired' : (billing?.subscriptionStatus || 'none');
  let preferredPlan = null;
  try { preferredPlan = localStorage.getItem('signupPlan'); } catch { /* ignore */ }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t('billing.title')}</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">{t('billing.subtitle')}</p>
      </div>

      {checkoutStatus === 'success' && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/20 dark:border-emerald-800/50 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 mt-0.5 shrink-0" />
          <p className="text-sm">{isActive ? t('billing.success_active') : t('billing.success_pending')}</p>
          <button className="ml-auto text-xs underline" onClick={() => setSearchParams({})}>{t('billing.dismiss')}</button>
        </div>
      )}
      {checkoutStatus === 'cancelled' && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300">
          <p className="text-sm">{t('billing.cancelled')}</p>
          <button className="ml-auto text-xs underline" onClick={() => setSearchParams({})}>{t('billing.dismiss')}</button>
        </div>
      )}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 dark:bg-red-900/20 dark:border-red-800/50 dark:text-red-400">
          <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}
      {billing && !billing.billingConfigured && (
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:border-amber-800/50 dark:text-amber-300 text-sm">
          {t('billing.not_configured')}
        </div>
      )}

      {/* CURRENT SUBSCRIPTION */}
      <Card className="rounded-2xl dark:bg-slate-900 dark:border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <CreditCard className="h-5 w-5 text-blue-600" />
            {t('billing.current_plan')}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isActive ? billing.plan : onTrial ? t('billing.free_trial') : t('billing.no_plan')}
              </span>
              <span className={cn('px-2.5 py-1 text-xs font-bold rounded-full uppercase',
                statusStyles[status] || 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400')}>
                {t(`billing.status.${status}`) === `billing.status.${status}` ? status : t(`billing.status.${status}`)}
              </span>
            </div>
            {onTrial && (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {(billing.trialDaysLeft === 1 ? t('billing.trial_banner_one') : t('billing.trial_banner')).replace('{days}', billing.trialDaysLeft)}
              </p>
            )}
            {billing?.currentPeriodEnd && (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {billing.cancelAtPeriodEnd ? t('billing.ends_on') : t('billing.renews_on')}{' '}
                {new Date(billing.currentPeriodEnd).toLocaleDateString()}
              </p>
            )}
            <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sparkles className="h-4 w-4" /> {t('billing.ai_usage')}: {billing?.aiUsageCount} / {billing?.aiUsageLimit}
            </p>
            {!billing?.hasAccess && billing?.enforced && (
              <p className="text-sm text-amber-700 dark:text-amber-400">{t('billing.read_only_notice')}</p>
            )}
          </div>

          {billing?.canManage && billing?.hasBillingAccount && (
            <Button
              variant="outline"
              className="rounded-xl"
              disabled={busy !== null}
              onClick={() => redirectTo('portal', {}, 'portal')}
            >
              {busy === 'portal' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ExternalLink className="h-4 w-4 mr-2" />}
              {t('billing.manage')}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* PENDING INVOICE (self-serve pay-by-invoice awaiting first payment) */}
      {billing?.pendingInvoiceUrl && (
        <Card className="rounded-2xl border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-900/10">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <Clock className="h-6 w-6 text-amber-600 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100">{t('billing.awaiting_payment')}</p>
              <p className="text-sm text-slate-600 dark:text-slate-400">{t('billing.awaiting_payment_hint')}</p>
            </div>
            <div className="flex gap-2">
              <Button asChild className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white">
                <a href={billing.pendingInvoiceUrl}><QrCode className="h-4 w-4 mr-2" />{t('billing.open_invoice')}</a>
              </Button>
              {billing.canManage && (
                <Button variant="outline" className="rounded-xl" disabled={busy !== null} onClick={cancelPending}>
                  {busy === 'cancel' && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  {t('billing.cancel_pending')}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {!billing?.canManage && (
        <p className="text-sm text-slate-500 dark:text-slate-400">{t('billing.admin_only')}</p>
      )}

      {/* PLANS — only when there's no active subscription (changes go through the Stripe portal) */}
      {!isActive && !billing?.pendingInvoiceUrl && (
        <div className="grid gap-4 md:grid-cols-2">
          {billing?.plans?.map((plan) => (
            <Card key={plan.key} className={cn("rounded-2xl dark:bg-slate-900 dark:border-slate-800 flex flex-col", preferredPlan === plan.key && "ring-2 ring-[#5EA36A]")}>
              <CardHeader>
                <CardTitle className="text-slate-900 dark:text-slate-100">{plan.name}</CardTitle>
                <CardDescription>{t('billing.plan_ai_limit').replace('{n}', plan.aiUsageLimit)}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col flex-1 gap-4">
                <ul className="space-y-2 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
                  disabled={!billing.canManage || !plan.available || !billing.billingConfigured || busy !== null}
                  onClick={() => redirectTo('checkout', { planKey: plan.key }, plan.key)}
                >
                  {busy === plan.key && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  {plan.available ? t('billing.subscribe') : t('billing.unavailable')}
                </Button>
                {plan.available && (
                  <>
                    <Button
                      variant="outline"
                      className="rounded-xl"
                      disabled={!billing.canManage || !billing.billingConfigured || busy !== null}
                      onClick={() => redirectTo('invoice-checkout', { planKey: plan.key }, `invoice-${plan.key}`)}
                    >
                      {busy === `invoice-${plan.key}` ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <QrCode className="h-4 w-4 mr-2" />}
                      {t('billing.pay_by_invoice')}
                    </Button>
                    <p className="text-xs text-slate-500 dark:text-slate-400 text-center -mt-2">{t('billing.pay_by_invoice_hint')}</p>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default BillingPage;
