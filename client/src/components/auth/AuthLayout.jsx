import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '@/components/common/BrandLogo';
import LanguageSelect from '@/components/common/LanguageSelect';
import { useTranslate } from '@/hooks/useTranslate';

const STANDARDS = [
  ['GRI Standards', 'auth.std_gri_d'],
  ['SASB Standards', 'auth.std_sasb_d'],
  ['ISO 14064-1', 'auth.std_iso_d'],
  ['IPCC 2006 · TGO', 'auth.std_ipcc_d'],
];

// Shared shell for login, signup, password reset, email verification and invitations.
// Form on the left; on large screens a quiet brand panel on the right listing the
// frameworks the platform reports against.
const AuthLayout = ({ children }) => {
  const t = useTranslate();
  const year = new Date().getFullYear();

  return (
    <div className="auth-shell min-h-screen grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] bg-white dark:bg-[#0e1a15] text-[#13261e] dark:text-[#e8f1ec]">
      <main className="flex min-h-screen flex-col px-[max(4vw,16px)] py-6">
        <div className="flex items-center justify-between gap-3">
          <Link to="/login" aria-label="RecyGlo"><BrandLogo variant="horizontal" className="h-8 w-auto" /></Link>
          <LanguageSelect className="w-[150px] h-9" />
        </div>

        <div className="flex flex-1 items-center py-10">
          <div className="w-full max-w-[380px] mx-auto">{children}</div>
        </div>

        <footer className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[13px] text-[#55665e] dark:text-[#9db3a8]">
          <span>{t('auth.rights').replace('{year}', year)}</span>
          <span>{t('auth.help')} <a className="font-medium text-[#13261e] dark:text-[#e8f1ec] hover:underline" href="mailto:contact@recyglo.com">contact@recyglo.com</a></span>
        </footer>
      </main>

      <aside className="hidden lg:flex flex-col justify-between bg-[#173528] text-[#e8f1ec] px-[max(4vw,40px)] py-12" aria-label={t('auth.panel_kicker')}>
        <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[#9db8a9]">{t('auth.panel_kicker')}</p>

        <div className="max-w-[520px]">
          <h1 className="text-[34px] xl:text-[38px] font-semibold leading-[1.18] tracking-[-0.01em] text-white">{t('auth.panel_title')}</h1>
          <p className="mt-4 text-[16px] leading-relaxed text-[#b9cfc2]">{t('auth.lead')}</p>

          <div className="mt-12">
            <p className="text-[13px] font-medium text-[#9db8a9]">{t('auth.std_title')}</p>
            <dl className="mt-3 border-t border-white/15">
              {STANDARDS.map(([name, desc]) => (
                <div key={name} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-4 border-b border-white/15 py-3.5 text-[15px]">
                  <dt className="font-semibold text-white">{name}</dt>
                  <dd className="text-[#b9cfc2]">{t(desc)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <p className="text-[13px] text-[#9db8a9]">English · ไทย · Tiếng Việt · 한국어 · မြန်မာ · Bahasa Melayu</p>
      </aside>
    </div>
  );
};

// Small shared pieces so every auth form looks the same.
export const AuthTitle = ({ title, sub }) => (
  <div className="mb-8">
    <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.01em] mb-2">{title}</h2>
    {sub && <p className="text-[15px] text-[#55665e] dark:text-[#9db3a8]">{sub}</p>}
  </div>
);

// `aside` sits at the right of the label row (e.g. "Forgot password?").
export const Field = ({ id, label, children, hint, aside }) => (
  <div className="mb-5">
    <div className="flex items-baseline justify-between gap-3 mb-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {aside}
    </div>
    {children}
    {hint && <p className="mt-1.5 text-xs text-[#55665e] dark:text-[#9db3a8]">{hint}</p>}
  </div>
);

export const PrimaryButton = ({ children, ...props }) => (
  <button
    {...props}
    className="w-full h-11 rounded-lg bg-[#1F4335] dark:bg-[#5EA36A] text-white dark:text-[#08130e] text-[15px] font-semibold transition-colors hover:bg-[#2a5845] dark:hover:bg-[#6fb57b] disabled:opacity-70 disabled:cursor-progress focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2f7a45]/40"
  >
    {children}
  </button>
);

export const Notice = ({ tone = 'ok', children }) => (
  <div role={tone === 'err' ? 'alert' : 'status'} className={tone === 'err'
    ? 'mt-4 rounded-lg border border-[#b42318]/25 px-3 py-2.5 text-sm text-[#b42318] dark:text-[#ff8a80] bg-[#b42318]/5'
    : 'mt-4 rounded-lg border border-[#5EA36A]/30 px-3 py-2.5 text-sm bg-[#5EA36A]/10'}
  >
    {children}
  </div>
);

export default AuthLayout;
