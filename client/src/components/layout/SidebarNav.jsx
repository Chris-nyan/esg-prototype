import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Target, ClipboardCheck, Database, FileUp, Leaf, FileText, Users, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslate } from '@/hooks/useTranslate';
import { useCarbonT } from '@/modules/carbon/i18n';

// Sidebar navigation grouped by the ESG workflow (Assess -> Collect -> Report), with workspace admin
// pages last. `match` lists every path prefix an item "owns", so it stays highlighted inside wizards.
// `roles` limits items to roles that can actually act on the page.
const SECTIONS = [
  {
    items: [
      { key: 'dashboard', href: '/app/dashboard', icon: LayoutDashboard, exact: true },
    ],
  },
  {
    label: 'assess',
    items: [
      { key: 'materiality', href: '/app/materiality-assessment', icon: Target },
      { key: 'surveys', href: '/app/surveys', icon: ClipboardCheck, match: ['/app/surveys', '/app/create-survey', '/app/schedule-survey'] },
    ],
  },
  {
    label: 'collect',
    items: [
      { key: 'data_hub', href: '/app/data-hub', icon: Database },
      { key: 'data_extraction', href: '/app/data-extraction', icon: FileUp },
      { key: 'carbon', href: '/app/carbon', icon: Leaf },
    ],
  },
  {
    label: 'report',
    items: [
      { key: 'reports', href: '/app/reports', icon: FileText, match: ['/app/reports', '/app/report/'] },
    ],
  },
  {
    label: 'workspace',
    divider: true,
    items: [
      { key: 'team', href: '/app/team', icon: Users, roles: ['COMPANY_ADMIN'] },
      { key: 'billing', href: '/app/billing', icon: CreditCard, roles: ['COMPANY_ADMIN'] },
    ],
  },
];

const isActive = (item, path) => {
  if (item.exact) return path === item.href;
  return (item.match || [item.href]).some((p) => path === p || path.startsWith(p.endsWith('/') ? p : `${p}/`) || path === p.replace(/\/$/, ''));
};

const SidebarNav = ({ billing, onNavigate }) => {
  const t = useTranslate();
  const ct = useCarbonT();
  const { pathname } = useLocation();
  let role = null;
  try { role = localStorage.getItem('userRole'); } catch { /* ignore */ }

  const label = (key) => (key === 'carbon' ? ct('title') : t(`layout.nav.${key}`));
  const badge = (key) => (key === 'billing' && billing?.onTrial ? `${billing.trialDaysLeft}d` : null);

  return (
    <nav aria-label={t('layout.menu')} className="space-y-5">
      {SECTIONS.map((section) => {
        const items = section.items.filter((i) => !i.roles || i.roles.includes(role));
        if (!items.length) return null;
        return (
          <div key={section.label || 'top'} className={cn(section.divider && 'pt-4 border-t border-slate-200 dark:border-slate-800')}>
            {section.label && (
              <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{t(`layout.sections.${section.label}`)}</p>
            )}
            <div className="space-y-1">
              {items.map((item) => {
                const active = isActive(item, pathname);
                const b = badge(item.key);
                return (
                  <Link
                    key={item.key}
                    to={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition-colors',
                      active ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800',
                    )}
                  >
                    <item.icon className="h-5 w-5 flex-none" aria-hidden="true" />
                    <span className="flex-1 truncate">{label(item.key)}</span>
                    {b && (
                      <span className={cn('text-[11px] font-semibold rounded-full px-2 py-0.5', active ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300')}>{b}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
};

export default SidebarNav;
