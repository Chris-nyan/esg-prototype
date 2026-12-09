import React from 'react';
import { Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BILLING_STATUS } from '@/lib/billing';

// Subscription status pill. Status color never carries meaning alone: icon + text label always.
const TONES = {
  good: 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-900/25 dark:text-emerald-300 dark:ring-emerald-800/60',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-900/25 dark:text-amber-300 dark:ring-amber-800/60',
  serious: 'bg-orange-50 text-orange-800 ring-orange-200 dark:bg-orange-900/25 dark:text-orange-300 dark:ring-orange-800/60',
  critical: 'bg-red-50 text-red-800 ring-red-200 dark:bg-red-900/25 dark:text-red-300 dark:ring-red-800/60',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
};

const StatusBadge = ({ status, className }) => {
  const meta = BILLING_STATUS[status] || { label: status, icon: Circle, tone: 'neutral' };
  const Icon = meta.icon;
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', TONES[meta.tone], className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
};

export default StatusBadge;
