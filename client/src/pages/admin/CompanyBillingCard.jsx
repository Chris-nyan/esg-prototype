import React, { useState } from 'react';
import axios from 'axios';
import { CreditCard, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STATUS_LABELS = {
  active: 'Active', trialing: 'Trial', past_due: 'Past due', canceled: 'Cancelled',
  unpaid: 'Unpaid', incomplete: 'Incomplete', incomplete_expired: 'Expired', paused: 'Paused', none: 'No subscription',
};

const PLAN_OPTIONS = [
  { key: 'standard', label: 'Standard' },
  { key: 'multi_entity', label: 'Multi-Entity' },
];

// Super-admin billing panel: shows the company's Stripe subscription and lets RecyGlo staff
// start an invoice-billed subscription for enterprise clients (customer pays via emailed invoice).
const CompanyBillingCard = ({ company, onChanged }) => {
  const defaultEmail = company.users?.find(u => u.role === 'COMPANY_ADMIN')?.email || '';
  const [form, setForm] = useState({ planKey: 'standard', billingEmail: defaultEmail, daysUntilDue: 30 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const status = company.subscriptionStatus || 'none';
  const isActive = ['active', 'trialing'].includes(status);
  const inputClass = "w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 dark:text-slate-200 px-3 py-2 text-sm";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!window.confirm(`Start an invoice-billed ${form.planKey === 'standard' ? 'Standard' : 'Multi-Entity'} subscription for ${company.name}? Stripe will email the first invoice to ${form.billingEmail}.`)) return;
    setSaving(true);
    setError('');
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/admin/companies/${company.id}/invoice-subscription`, form);
      onChanged();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create subscription');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800">
        <CardTitle className="text-lg dark:text-slate-100 flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-blue-600" /> Billing
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'}`}>
            {STATUS_LABELS[status] || status}
          </span>
          <span className="text-slate-600 dark:text-slate-400">Plan: <b>{company.plan || '—'}</b></span>
          {company.currentPeriodEnd && (
            <span className="text-slate-500">
              {company.cancelAtPeriodEnd ? 'Ends' : 'Renews'} {new Date(company.currentPeriodEnd).toLocaleDateString()}
            </span>
          )}
          {company.stripeCustomerId && (
            <a
              className="text-blue-600 hover:underline"
              href={`https://dashboard.stripe.com/customers/${company.stripeCustomerId}`}
              target="_blank" rel="noreferrer"
            >
              Open in Stripe
            </a>
          )}
        </div>

        {!isActive && (
          <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-4 items-end border-t border-slate-100 dark:border-slate-800 pt-4">
            <p className="sm:col-span-4 text-sm text-slate-500 dark:text-slate-400">
              Invoice billing (enterprise): Stripe emails an invoice the client pays by card or PromptPay. Self-serve card customers subscribe themselves from their Billing page instead.
            </p>
            <label className="text-xs font-semibold text-slate-500 space-y-1">
              Plan
              <select className={inputClass} value={form.planKey} onChange={e => setForm({ ...form, planKey: e.target.value })}>
                {PLAN_OPTIONS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-500 space-y-1 sm:col-span-2">
              Billing email
              <input type="email" required className={inputClass} value={form.billingEmail} onChange={e => setForm({ ...form, billingEmail: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-500 space-y-1">
              Days until due
              <input type="number" min="1" max="365" className={inputClass} value={form.daysUntilDue} onChange={e => setForm({ ...form, daysUntilDue: e.target.value })} />
            </label>
            {error && <p className="sm:col-span-4 text-sm text-red-600">{error}</p>}
            <div className="sm:col-span-4">
              <Button type="submit" disabled={saving} className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white">
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Start invoiced subscription
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
};

export default CompanyBillingCard;
