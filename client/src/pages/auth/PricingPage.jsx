import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Check, Loader2, QrCode, CreditCard } from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import { LANGUAGES, authLink } from '@/components/auth/authStyles';
import { useLanguage } from '@/context/LanguageContext';
import { useTranslate } from '@/hooks/useTranslate';
import { formatMoney } from '@/lib/billing';

const API = import.meta.env.VITE_API_URL;

// Public pricing page: plans + amounts from /api/billing/plans, CTA into the free-trial signup.
const PricingPage = () => {
  const t = useTranslate();
  const { lang, setLang } = useLanguage();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    axios.get(`${API}/api/billing/plans`).then((r) => setData(r.data)).catch(() => setFailed(true));
  }, []);

  return (
    <div className="auth-shell min-h-screen bg-white dark:bg-[#0e1a15] text-[#13261e] dark:text-[#e8f1ec]">
      <header className="flex items-center justify-between gap-3 px-[max(5vw,16px)] py-5 border-b border-[#e3ebe6] dark:border-[#26392f]">
        <Link to="/pricing"><BrandLogo variant="horizontal" className="h-9 w-auto" /></Link>
        <div className="flex items-center gap-3">
          <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language" className="min-h-10 rounded-[10px] border border-[#d5e0da] dark:border-[#26392f] bg-[#f6faf7] dark:bg-[#13231c] px-2.5 text-sm">
            {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
          <Link to="/login" className={`${authLink} text-sm whitespace-nowrap`}>{t('auth.signin')}</Link>
        </div>
      </header>

      <section className="bg-[#1F4335] text-white px-[max(5vw,16px)] py-12 sm:py-16">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-[clamp(32px,4.4vw,52px)] font-extrabold leading-[1.06] tracking-[-0.02em] max-w-[16em]">{t('pricing.title')}</h1>
          <p className="mt-4 text-[17px] text-[#d9eadf] max-w-[36em]">{t('pricing.sub').replace('{days}', data?.trialDays || 14)}</p>
        </div>
      </section>

      <section className="px-[max(5vw,16px)] -mt-8 pb-14">
        <div className="max-w-5xl mx-auto">
          {!data && !failed && <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[#5EA36A]" /></div>}
          {failed && <p className="rounded-xl bg-white dark:bg-[#13231c] border border-[#d5e0da] dark:border-[#26392f] p-6">{t('pricing.failed')}</p>}
          {data && (
            <div className="grid gap-5 md:grid-cols-2">
              {data.plans.map((p, i) => (
                <div key={p.key} className={`relative flex flex-col rounded-2xl bg-white dark:bg-[#13231c] p-7 border ${i === 0 ? 'border-[#5EA36A] shadow-[0_8px_30px_rgba(31,67,53,0.12)]' : 'border-[#d5e0da] dark:border-[#26392f]'}`}>
                  {i === 0 && <span className="absolute -top-3 left-7 rounded-full bg-[#5EA36A] text-white text-xs font-bold px-3 py-1">{t('pricing.popular')}</span>}
                  <h2 className="text-xl font-bold">{p.name}</h2>
                  <p className="mt-3 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold tracking-[-0.02em] tabular-nums">{p.amount != null ? formatMoney(p.amount, p.currency) : '—'}</span>
                    {p.interval && <span className="text-[#55665e] dark:text-[#9db3a8]">/ {p.interval === 'year' ? t('pricing.year') : t('pricing.month')}</span>}
                  </p>
                  <p className="text-xs text-[#55665e] dark:text-[#9db3a8] mt-1">{t('pricing.excl_vat')}</p>
                  <ul className="mt-6 space-y-2.5 flex-1">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5 text-[15px]"><Check className="h-5 w-5 flex-none text-[#5EA36A]" />{f}</li>
                    ))}
                  </ul>
                  <Link to={`/signup?plan=${p.key}`} className="mt-7 flex items-center justify-center min-h-[52px] rounded-xl bg-[#1F4335] dark:bg-[#5EA36A] text-white dark:text-[#08130e] font-bold hover:brightness-110">
                    {t('pricing.cta').replace('{days}', data.trialDays)}
                  </Link>
                </div>
              ))}
            </div>
          )}
          <div className="mt-8 grid gap-3 sm:grid-cols-2 text-sm text-[#55665e] dark:text-[#9db3a8]">
            <p className="flex gap-2.5"><CreditCard className="h-5 w-5 flex-none text-[#5EA36A]" />{t('pricing.pay_card')}</p>
            <p className="flex gap-2.5"><QrCode className="h-5 w-5 flex-none text-[#5EA36A]" />{t('pricing.pay_invoice')}</p>
          </div>
          <p className="mt-8 text-sm text-[#55665e] dark:text-[#9db3a8]">
            {t('pricing.enterprise')} <a href="mailto:esg@recyglo.com" className={authLink}>esg@recyglo.com</a>
          </p>
        </div>
      </section>
    </div>
  );
};

export default PricingPage;
