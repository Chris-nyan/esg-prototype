import { CheckCircle2, Clock, AlertTriangle, XCircle, MinusCircle, Circle, Hourglass } from 'lucide-react';

// Stripe subscription status -> label + icon + reserved status color.
// Rendered by components/common/StatusBadge (icon + label, never color alone).
export const BILLING_STATUS = {
  active: { label: 'Active', icon: CheckCircle2, tone: 'good' },
  trialing: { label: 'Trial', icon: Hourglass, tone: 'good' },
  free_trial: { label: 'Free trial', icon: Hourglass, tone: 'good' },
  trial_expired: { label: 'Trial ended', icon: MinusCircle, tone: 'neutral' },
  incomplete: { label: 'Awaiting payment', icon: Clock, tone: 'warning' },
  past_due: { label: 'Past due', icon: AlertTriangle, tone: 'serious' },
  unpaid: { label: 'Unpaid', icon: XCircle, tone: 'critical' },
  paused: { label: 'Paused', icon: MinusCircle, tone: 'neutral' },
  canceled: { label: 'Cancelled', icon: MinusCircle, tone: 'neutral' },
  incomplete_expired: { label: 'Expired', icon: MinusCircle, tone: 'neutral' },
  none: { label: 'No subscription', icon: Circle, tone: 'neutral' },
};

// ฿2,900 / ฿12.9K (compact for tiles)
export const formatMoney = (amount, currency = 'THB', { compact = false } = {}) => {
  if (amount == null) return '—';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      notation: compact && Math.abs(amount) >= 10000 ? 'compact' : 'standard',
      maximumFractionDigits: compact && Math.abs(amount) >= 10000 ? 1 : 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
};

export const stripeDashboardUrl = (path, testMode) => `https://dashboard.stripe.com/${testMode ? 'test/' : ''}${path}`;
