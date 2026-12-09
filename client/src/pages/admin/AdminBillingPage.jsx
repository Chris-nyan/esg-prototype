import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { Loader2, RefreshCw, Download, Search, ExternalLink, AlertTriangle, CreditCard, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import StatusBadge from '@/components/common/StatusBadge';
import { BILLING_STATUS, formatMoney, stripeDashboardUrl } from '@/lib/billing';
import { cn } from '@/lib/utils';

const API = import.meta.env.VITE_API_URL;

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active', match: (s) => s === 'active' || s === 'trialing' },
  { key: 'trial', label: 'Free trials', match: (s) => s === 'free_trial' },
  { key: 'attention', label: 'Needs attention', match: (s) => ['incomplete', 'past_due', 'unpaid'].includes(s) },
  { key: 'none', label: 'No subscription', match: (s) => ['none', 'canceled', 'incomplete_expired', 'trial_expired'].includes(s) },
];

const StatTile = ({ label, value, sub }) => (
  <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
    <CardContent className="p-5">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
    </CardContent>
  </Card>
);

const AdminBillingPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const load = async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${API}/api/admin/billing/overview`, { params: refresh ? { refresh: 1 } : {} });
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load billing overview.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const f = FILTERS.find((x) => x.key === filter);
    const q = query.trim().toLowerCase();
    return data.rows
      .filter((r) => !f?.match || f.match(r.status))
      .filter((r) => !q || r.name.toLowerCase().includes(q) || (r.plan || '').toLowerCase().includes(q));
  }, [data, filter, query]);

  const exportExcel = () => {
    const sheet = XLSX.utils.json_to_sheet(rows.map((r) => ({
      Company: r.name,
      Plan: r.plan || '',
      Status: BILLING_STATUS[r.status]?.label || r.status,
      'Payment method': r.method === 'invoice' ? 'Invoice' : r.method === 'card' ? 'Card' : '',
      Amount: r.amount ?? '',
      Currency: r.currency || '',
      Interval: r.interval || '',
      'Renews / ends': r.currentPeriodEnd ? new Date(r.currentPeriodEnd).toLocaleDateString() : '',
      'Cancels at period end': r.cancelAtPeriodEnd ? 'Yes' : '',
      Users: r.users,
      'Trial ends': r.trialEndsAt ? new Date(r.trialEndsAt).toLocaleDateString() : '',
      Source: r.signupSource === 'self_serve' ? 'Self sign-up' : 'Created by RecyGlo',
      'Stripe customer': r.stripeCustomerId || '',
    })));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Subscriptions');
    XLSX.writeFile(book, `recyglo-subscriptions-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (error && !data) return <div className="p-6 rounded-xl border border-red-200 bg-red-50 text-red-700 dark:bg-red-900/20 dark:border-red-800/50 dark:text-red-400">{error}</div>;

  const t = data.totals;
  const countFor = (key) => (key === 'all' ? data.rows.length : data.rows.filter((r) => FILTERS.find((f) => f.key === key).match(r.status)).length);

  return (
    <div className="space-y-6 text-left pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-3">
            Billing &amp; Subscriptions
            {data.testMode && <span className="text-xs font-semibold uppercase tracking-wider rounded-md px-2 py-1 bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">Stripe test mode</span>}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Every company's subscription, synced from Stripe.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw className={cn('h-4 w-4 mr-2', refreshing && 'animate-spin')} /> Refresh
          </Button>
          <Button className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white" onClick={exportExcel} disabled={!rows.length}>
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
        </div>
      </div>

      {data.stripeError && (
        <div className="flex items-center gap-2 p-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:border-amber-800/50 dark:text-amber-300 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {data.stripeError}
        </div>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Monthly recurring revenue"
          value={t.mrr != null ? formatMoney(t.mrr, t.currency, { compact: true }) : '—'}
          sub={t.mrr == null ? t.mrrByCurrency.map((m) => formatMoney(m.amount, m.currency)).join(' · ') : 'Active, trial and past-due subscriptions'}
        />
        <StatTile label="Active subscriptions" value={t.active} sub={t.cancelling ? `${t.cancelling} cancelling at period end` : `of ${t.companies} companies`} />
        <StatTile label="Needs attention" value={t.attention} sub="Awaiting payment, past due or unpaid" />
        <StatTile label="Free trials" value={t.trials ?? 0} sub={`${t.noSubscription} with no plan or trial`} />
      </div>

      {/* Needs attention */}
      {data.attention.length > 0 && (
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg dark:text-slate-100">Needs attention</CardTitle>
            <CardDescription>Follow up on these before they lose access.</CardDescription>
          </CardHeader>
          <CardContent className="pt-0 divide-y divide-slate-100 dark:divide-slate-800">
            {data.attention.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                <StatusBadge status={r.status} />
                <Link to={`/admin/companies/${r.id}`} className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600">{r.name}</Link>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {r.plan || ''}{r.amount != null ? ` · ${formatMoney(r.amount, r.currency)}/${r.interval || 'mo'}` : ''}{r.method ? ` · ${r.method === 'invoice' ? 'Invoice' : 'Card'}` : ''}
                </span>
                {r.stripeCustomerId && (
                  <a className="ml-auto text-sm text-blue-600 hover:underline inline-flex items-center gap-1" href={stripeDashboardUrl(`customers/${r.stripeCustomerId}`, data.testMode)} target="_blank" rel="noreferrer">
                    Open in Stripe <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Filters + table */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120] overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center gap-3 p-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={cn('rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                  filter === f.key ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700')}
              >
                {f.label} <span className="ml-1 tabular-nums opacity-75">{countFor(f.key)}</span>
              </button>
            ))}
          </div>
          <div className="relative md:ml-auto md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company or plan"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 dark:text-slate-200 pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Renews / ends</th>
                <th className="px-4 py-3 text-right">Links</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <Link to={`/admin/companies/${r.id}`} className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600">{r.name}</Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{r.users} user{r.users === 1 ? '' : 's'}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{r.plan || '—'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                    {r.status === 'free_trial' && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{r.trialDaysLeft} day{r.trialDaysLeft === 1 ? '' : 's'} left</p>}
                    {r.signupSource === 'self_serve' && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Self sign-up</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                    {r.method === 'invoice' && <span className="inline-flex items-center gap-1.5"><FileText className="h-4 w-4 text-slate-400" />Invoice</span>}
                    {r.method === 'card' && <span className="inline-flex items-center gap-1.5"><CreditCard className="h-4 w-4 text-slate-400" />Card</span>}
                    {!r.method && '—'}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-900 dark:text-slate-100">
                    {r.amount != null ? <>{formatMoney(r.amount, r.currency)}<span className="text-slate-500 dark:text-slate-400">/{r.interval === 'year' ? 'yr' : 'mo'}</span></> : '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {r.currentPeriodEnd ? new Date(r.currentPeriodEnd).toLocaleDateString() : '—'}
                    {r.cancelAtPeriodEnd && <p className="text-xs text-orange-700 dark:text-orange-300">Cancels at period end</p>}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {r.stripeSubscriptionId ? (
                      <a className="text-blue-600 hover:underline inline-flex items-center gap-1" href={stripeDashboardUrl(`subscriptions/${r.stripeSubscriptionId}`, data.testMode)} target="_blank" rel="noreferrer">
                        Stripe <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : <span className="text-slate-400">—</span>}
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">No companies match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="text-xs text-slate-400 dark:text-slate-500">Updated {new Date(data.generatedAt).toLocaleString()}. Stripe data refreshes every minute; use Refresh for the latest.</p>
    </div>
  );
};

export default AdminBillingPage;
