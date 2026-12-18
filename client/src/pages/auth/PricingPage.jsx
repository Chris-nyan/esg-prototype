import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Check, Loader2, QrCode, CreditCard, Sprout, TrendingUp, Building2, Users, MapPin, FileText, FileSpreadsheet, Sparkles, ArrowRight } from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import LanguageSelect from '@/components/common/LanguageSelect';
import { authLink } from '@/components/auth/authStyles';
import { useTranslate } from '@/hooks/useTranslate';
import en from '@/locales/en.json';

const API = import.meta.env.VITE_API_URL;
const n = (x) => Number(x || 0).toLocaleString('en-US');
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? String(v[k]) : m));

const LOOK = {
  free: { icon: Sprout, dark: false },
  standard: { icon: TrendingUp, dark: false, badge: 'pricing.popular' },
  pro: { icon: Building2, dark: true, badge: 'pricing.best_value' },
};

// Public pricing page: plans, prices and credit costs come from /api/billing/plans.
const PricingPage = () => {
  const t = useTranslate();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [currency, setCurrency] = useState('thb');

  useEffect(() => {
    axios.get(`${API}/api/billing/plans`).then((r) => setData(r.data)).catch(() => setFailed(true));
  }, []);

  const sym = currency === 'thb' ? '฿' : '$';
  // Feature text comes from server/src/config/pricing.js (English). Use the translation only while
  // the English locale still matches it, so edits to pricing.js show up even before locales are updated.
  const tr = (key, fallback) => (en.pricing?.[key.split('.')[1]] === fallback ? t(key) : fallback);

  return (
    <div className="auth-shell min-h-screen bg-[#f6f9f7] dark:bg-[#0b1611] text-[#13261e] dark:text-[#e8f1ec]">
      <header className="relative z-20 flex items-center justify-between gap-3 px-[max(5vw,16px)] py-5 bg-white/90 dark:bg-[#0e1a15]/90 backdrop-blur border-b border-[#e3ebe6] dark:border-[#26392f]">
        <Link to="/pricing"><BrandLogo variant="horizontal" className="h-9 w-auto" /></Link>
        <div className="flex items-center gap-3">
          <LanguageSelect />
          <Link to="/login" className={`${authLink} text-sm whitespace-nowrap`}>{t('auth.signin')}</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#1F4335] text-white px-[max(5vw,16px)] pt-14 pb-36 sm:pt-20 sm:pb-44">
        <div aria-hidden className="pointer-events-none absolute -top-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-[#5EA36A]/35 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-48 -right-24 h-[30rem] w-[30rem] rounded-full bg-[#9fd8a8]/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] bg-[radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px]" />
        <div className="relative max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 ring-1 ring-white/20 px-3.5 py-1.5 text-sm font-semibold text-[#cfe9d5]">
            <Sparkles className="h-4 w-4" />{t('pricing.eyebrow')}
          </span>
          <h1 className="mt-5 text-[clamp(34px,5vw,58px)] font-extrabold leading-[1.12] tracking-[-0.025em]">{t('pricing.title')}</h1>
          <p className="mt-4 text-lg text-[#d9eadf] max-w-[34em] mx-auto">{t('pricing.sub')}</p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {[1, 2, 3, 4].map((i) => (
              <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-sm text-[#e5f3e8]"><Check className="h-4 w-4 text-[#9fd8a8]" />{t(`pricing.chip_${i}`)}</li>
            ))}
          </ul>
          <div className="mt-8 inline-flex rounded-full bg-black/20 p-1 ring-1 ring-white/15" role="radiogroup" aria-label={t('credits.currency')}>
            {['thb', 'usd'].map((c) => (
              <button key={c} type="button" role="radio" aria-checked={currency === c} onClick={() => setCurrency(c)}
                className={`min-w-[84px] h-10 px-4 rounded-full text-sm font-bold transition-colors ${currency === c ? 'bg-white text-[#1F4335] shadow' : 'text-white/80 hover:text-white'}`}>
                {c === 'thb' ? '฿ THB' : '$ USD'}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="relative px-[max(5vw,16px)] -mt-24 sm:-mt-28 pb-16">
        <div className="max-w-6xl mx-auto">
          {!data && !failed && <div className="flex justify-center py-16 rounded-3xl bg-white dark:bg-[#13231c]"><Loader2 className="h-8 w-8 animate-spin text-[#5EA36A]" /></div>}
          {failed && <p className="rounded-2xl bg-white dark:bg-[#13231c] border border-[#d5e0da] dark:border-[#26392f] p-6">{t('pricing.failed')}</p>}
          {data && (
            <div className="grid gap-6 md:grid-cols-3 md:items-stretch">
              {data.plans.map((p) => {
                const look = LOOK[p.key] || LOOK.free;
                const Icon = look.icon;
                const dark = look.dark;
                const price = p.monthly[currency];
                const sub = dark ? 'text-[#b9d3c3]' : 'text-[#55665e] dark:text-[#9db3a8]';
                return (
                  <div key={p.key} className={`relative flex flex-col rounded-3xl p-7 sm:p-8 transition-transform duration-200 hover:-translate-y-1 ${
                    dark ? 'bg-gradient-to-br from-[#1F4335] via-[#183a2c] to-[#0f251c] text-white shadow-[0_24px_60px_-20px_rgba(15,37,28,0.7)] ring-1 ring-[#5EA36A]/40'
                      : p.key === 'standard' ? 'bg-white dark:bg-[#13231c] ring-2 ring-[#5EA36A] shadow-[0_24px_60px_-24px_rgba(31,67,53,0.35)]'
                        : 'bg-white dark:bg-[#13231c] ring-1 ring-[#d5e0da] dark:ring-[#26392f] shadow-[0_12px_40px_-24px_rgba(31,67,53,0.3)]'}`}>
                    {look.badge && (
                      <span className={`absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-wide shadow ${dark ? 'bg-[#d7f36b] text-[#13261e]' : 'bg-[#5EA36A] text-white'}`}>{t(look.badge)}</span>
                    )}
                    <div className="flex items-center gap-3">
                      <span className={`grid h-11 w-11 place-items-center rounded-2xl ${dark ? 'bg-white/10 text-[#d7f36b]' : 'bg-[#e8f4ea] text-[#2f7a45] dark:bg-[#1c3328] dark:text-[#7cc489]'}`}><Icon className="h-5 w-5" /></span>
                      <h2 className="text-2xl font-extrabold tracking-[-0.01em]">{p.name}</h2>
                    </div>
                    <p className={`mt-3 text-[15px] min-h-[3.3em] leading-snug ${sub}`}>{t(`pricing.tag_${p.key}`)}</p>

                    <p className="mt-5 flex items-baseline gap-1.5">
                      <span className="text-5xl font-extrabold tracking-[-0.03em] tabular-nums">{price ? `${sym}${n(price)}` : `${sym}0`}</span>
                      <span className={sub}>/ {t('pricing.month')}</span>
                    </p>
                    <p className={`text-xs mt-1 h-4 ${sub}`}>{price ? t('pricing.excl_vat') : t('credits.free_forever')}</p>

                    <div className={`mt-5 rounded-2xl px-4 py-3 ${dark ? 'bg-white/[0.08]' : 'bg-[#f0f7f1] dark:bg-[#1a2e24]'}`}>
                      <p className={`flex items-center gap-2 font-extrabold ${dark ? 'text-[#d7f36b]' : 'text-[#2f7a45] dark:text-[#7cc489]'}`}>
                        <Sparkles className="h-4 w-4" />{fill(t(p.creditsRecurring ? 'credits.credits_month' : 'credits.credits_once'), { n: n(p.credits) })}
                      </p>
                      <p className={`text-sm mt-0.5 ${sub}`}>{fill(t(Math.floor(p.credits / data.costs.report.base) === 1 ? 'pricing.approx_one' : 'pricing.approx'), { r: n(Math.floor(p.credits / data.costs.report.base)), s: n(Math.floor(p.credits / data.costs.snapshot.base)) })}</p>
                    </div>

                    <div className={`mt-4 grid grid-cols-3 gap-2 text-center text-xs ${sub}`}>
                      {[[<Users key="i" className="h-4 w-4 mx-auto mb-1 opacity-80" />, p.limits.users, 'users'], [<Building2 key="i" className="h-4 w-4 mx-auto mb-1 opacity-80" />, p.limits.entities, 'entities'], [<MapPin key="i" className="h-4 w-4 mx-auto mb-1 opacity-80" />, p.limits.sites, 'sites']].map(([icon, v, k]) => (
                        <div key={k} className={`rounded-xl py-2 ${dark ? 'bg-white/[0.05]' : 'bg-[#f6f9f7] dark:bg-[#172a21]'}`}>
                          {icon}
                          <span className={`block text-base font-bold tabular-nums ${dark ? 'text-white' : 'text-[#13261e] dark:text-[#e8f1ec]'}`}>{v}</span>
                          {t(`pricing.limit_${k}`)}
                        </div>
                      ))}
                    </div>

                    <ul className="mt-6 space-y-3 flex-1">
                      {p.features.map((f, i) => (
                        <li key={f} className="flex gap-2.5 text-[15px]">
                          <span className={`mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full ${dark ? 'bg-[#d7f36b] text-[#13261e]' : 'bg-[#5EA36A] text-white'}`}><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>{tr(`pricing.f_${p.key}_${i + 1}`, f)}
                        </li>
                      ))}
                    </ul>

                    <Link to={p.key === 'free' ? '/signup' : `/signup?plan=${p.key}`}
                      className={`group mt-8 flex items-center justify-center gap-2 min-h-[54px] rounded-2xl font-bold transition ${
                        dark ? 'bg-[#d7f36b] text-[#13261e] hover:bg-[#e3f88f]'
                          : p.key === 'standard' ? 'bg-[#1F4335] text-white hover:bg-[#2a5845] dark:bg-[#5EA36A] dark:text-[#08130e]'
                            : 'ring-1 ring-[#1F4335] text-[#1F4335] hover:bg-[#1F4335] hover:text-white dark:ring-[#5EA36A] dark:text-[#7cc489]'}`}>
                      {p.key === 'free' ? t('pricing.cta') : fill(t('pricing.cta_paid'), { plan: p.name })}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          {/* Credits explained */}
          {data && (
            <div className="mt-14 rounded-3xl bg-white dark:bg-[#13231c] ring-1 ring-[#d5e0da] dark:ring-[#26392f] p-7 sm:p-10">
              <div className="max-w-2xl">
                <h3 className="text-2xl font-extrabold tracking-[-0.01em]">{t('pricing.credits_title')}</h3>
                <p className="mt-2 text-[#55665e] dark:text-[#9db3a8]">{t('pricing.credits_sub')}</p>
              </div>
              <div className="mt-7 grid gap-4 sm:grid-cols-3">
                {[
                  [<FileSpreadsheet key="i" className="h-6 w-6 text-[#5EA36A]" />, data.costs.snapshot.base, fill(t('credits.cost_snapshot'), { rows: n(data.costs.snapshot.includedRows) })],
                  [<FileText key="i" className="h-6 w-6 text-[#5EA36A]" />, data.costs.report.base, fill(t('credits.cost_report'), { rows: n(data.costs.report.includedRows) })],
                  [<Sparkles key="i" className="h-6 w-6 text-[#5EA36A]" />, data.costs.aiRevision, t('credits.cost_ai')],
                ].map(([icon, cost, label]) => (
                  <div key={label} className="rounded-2xl bg-[#f6f9f7] dark:bg-[#172a21] p-5">
                    {icon}
                    <p className="mt-3 text-3xl font-extrabold tabular-nums">{n(cost)}<span className="ml-1.5 text-sm font-semibold text-[#55665e] dark:text-[#9db3a8]">{t('credits.title').toLowerCase()}</span></p>
                    <p className="mt-1 text-sm text-[#55665e] dark:text-[#9db3a8]">{label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-sm text-[#55665e] dark:text-[#9db3a8]">{fill(t('credits.cost_extra'), { cost: n(data.costs.perExtraRows), rows: n(data.costs.extraRowsBlock) })} · {t('credits.cost_free')}</p>
            </div>
          )}

          {/* FAQ */}
          <div className="mt-14">
            <h3 className="text-2xl font-extrabold tracking-[-0.01em] text-center">{t('pricing.faq_title')}</h3>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="rounded-2xl bg-white dark:bg-[#13231c] ring-1 ring-[#d5e0da] dark:ring-[#26392f] p-6">
                  <p className="font-bold">{t(`pricing.faq_q${i}`)}</p>
                  <p className="mt-2 text-[15px] text-[#55665e] dark:text-[#9db3a8]">{t(`pricing.faq_a${i}`)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row sm:items-center sm:justify-center gap-3 sm:gap-8 text-sm text-[#55665e] dark:text-[#9db3a8]">
            <p className="flex gap-2.5"><CreditCard className="h-5 w-5 flex-none text-[#5EA36A]" />{t('pricing.pay_card')}</p>
            <p className="flex gap-2.5"><QrCode className="h-5 w-5 flex-none text-[#5EA36A]" />{t('pricing.pay_invoice')}</p>
          </div>
          <p className="mt-6 text-center text-sm text-[#55665e] dark:text-[#9db3a8]">
            {t('pricing.enterprise')} <a href="mailto:esg@recyglo.com" className={authLink}>esg@recyglo.com</a>
          </p>
        </div>
      </section>
    </div>
  );
};

export default PricingPage;
