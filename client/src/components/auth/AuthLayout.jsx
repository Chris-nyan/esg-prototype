import React from 'react';
import { Link } from 'react-router-dom';
import AuthScene from './AuthScene';
import BrandLogo from '@/components/common/BrandLogo';
import { useLanguage } from '@/context/LanguageContext';
import { useTranslate } from '@/hooks/useTranslate';
import { LANGUAGES } from './authStyles';


const Check = () => (
  <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] flex-none mt-px" fill="none" stroke="#9fd7a8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.6 2.5L16 9.5" />
  </svg>
);

// Shared shell for login, signup, password reset, email verification and invitations:
// brand landscape panel on the left (a slim band on phones) and the form on the right.
const AuthLayout = ({ children }) => {
  const { lang, setLang } = useLanguage();
  const t = useTranslate();

  return (
    <div className="auth-shell min-h-screen grid lg:grid-cols-[55fr_45fr] bg-white dark:bg-[#0e1a15] text-[#13261e] dark:text-[#e8f1ec]">
      <section className="relative overflow-hidden bg-[#1F4335] text-white flex flex-col justify-between px-[max(4vw,20px)] py-5 lg:py-10 min-h-[200px] lg:min-h-screen" aria-label="RecyGlo ESG Platform">
        <AuthScene />
        <div className="relative z-10">
          <Link to="/login"><BrandLogo variant="horizontal" onDark className="h-9 lg:h-10 w-auto" /></Link>
          <div className="hidden lg:block">
            <h1 className="mt-11 mb-3.5 max-w-[13em] text-[clamp(32px,3.6vw,48px)] font-extrabold leading-[1.08] tracking-[-0.02em]">{t('auth.hero')}</h1>
            <p className="max-w-[30em] text-[17px] text-[#d9eadf]">{t('auth.lead')}</p>
            <ul className="mt-7 grid max-w-[30em] gap-3">
              {['p1', 'p2', 'p3'].map((k) => (
                <li key={k} className="flex gap-3 text-[15px] text-[#eef6f0]"><Check />{t(`auth.${k}`)}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="relative z-10 hidden lg:flex flex-wrap gap-2">
          {['b1', 'b2', 'b3'].map((k) => (
            <span key={k} className="rounded-full bg-[#DCEFD9] px-3 py-1 text-[13px] font-semibold text-[#1F4335]">{t(`auth.${k}`)}</span>
          ))}
        </div>
      </section>

      <main className="flex flex-col px-[max(5vw,16px)] py-7 lg:py-10 lg:justify-center">
        <div className="w-full max-w-[400px] mx-auto">
          <div className="flex items-center justify-between gap-3 mb-7 lg:mb-12">
            <span className="hidden lg:block"><BrandLogo variant="horizontal" className="h-[34px] w-auto" /></span>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              aria-label="Language"
              className="ml-auto min-h-10 rounded-[10px] border border-[#d5e0da] dark:border-[#26392f] bg-[#f6faf7] dark:bg-[#13231c] px-2.5 text-sm"
            >
              {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </div>
          {children}
          <p className="mt-8 pt-5 border-t border-[#d5e0da] dark:border-[#26392f] text-sm text-[#55665e] dark:text-[#9db3a8]">
            {t('auth.help')} <a className="font-semibold text-[#2f7a45] dark:text-[#7cc489] hover:underline" href="mailto:esg@recyglo.com">esg@recyglo.com</a>
          </p>
        </div>
      </main>
    </div>
  );
};

// Small shared pieces so every auth form looks the same.
export const AuthTitle = ({ title, sub }) => (
  <div className="mb-7">
    <h2 className="text-[32px] font-extrabold leading-[1.1] tracking-[-0.02em] mb-2">{title}</h2>
    {sub && <p className="text-[#55665e] dark:text-[#9db3a8]">{sub}</p>}
  </div>
);

export const Field = ({ id, label, children, hint }) => (
  <div className="mb-[18px]">
    <label htmlFor={id} className="block text-sm font-semibold mb-1.5">{label}</label>
    {children}
    {hint && <p className="mt-1.5 text-xs text-[#55665e] dark:text-[#9db3a8]">{hint}</p>}
  </div>
);

export const PrimaryButton = ({ children, ...props }) => (
  <button
    {...props}
    className="w-full min-h-[52px] rounded-xl bg-[#1F4335] dark:bg-[#5EA36A] text-white dark:text-[#08130e] text-base font-bold transition hover:brightness-110 active:translate-y-px disabled:opacity-70 disabled:cursor-progress focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2f7a45]/40"
  >
    {children}
  </button>
);

export const Notice = ({ tone = 'ok', children }) => (
  <div role={tone === 'err' ? 'alert' : 'status'} className={tone === 'err'
    ? 'mt-4 rounded-[10px] px-3 py-2.5 text-sm text-[#b42318] dark:text-[#ff8a80] bg-[#b42318]/10'
    : 'mt-4 rounded-[10px] px-3 py-2.5 text-sm bg-[#5EA36A]/15'}
  >
    {children}
  </div>
);

export default AuthLayout;
