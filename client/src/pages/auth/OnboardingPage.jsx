import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Building2, Users, Rocket, ClipboardList, Database, LayoutDashboard, X, Loader2, Check } from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import CompanyLogoUploader from '@/components/common/CompanyLogoUploader';
import { Field, PrimaryButton, Notice } from '@/components/auth/AuthLayout';
import { inputClass, authLink } from '@/components/auth/authStyles';
import { INDUSTRIES, COUNTRIES } from '@/lib/companyOptions';
import { useTranslate } from '@/hooks/useTranslate';
import { useLanguage } from '@/context/LanguageContext';
import { cn } from '@/lib/utils';

const API = import.meta.env.VITE_API_URL;

// Three short, skippable steps for a new self-serve company admin.
const OnboardingPage = () => {
  const t = useTranslate();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState({ name: '', industry: '', country: '', logoUrl: null });
  const [invites, setInvites] = useState([]); // sent this session
  const [invite, setInvite] = useState({ email: '', role: 'USER' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`${API}/api/company/profile`).then(({ data }) => setProfile({
      name: data.name || '', industry: data.industry || '', country: data.country || '', logoUrl: data.logoUrl || null,
    })).catch(() => {});
  }, []);

  const finish = async (to = '/app/dashboard') => {
    try { await axios.post(`${API}/api/company/onboarding/complete`); } catch { /* non-blocking */ }
    navigate(to, { replace: true });
  };

  const saveProfile = async () => {
    setBusy(true);
    setError('');
    try {
      await axios.patch(`${API}/api/company/profile`, { name: profile.name, industry: profile.industry, country: profile.country });
      setStep(1);
    } catch (err) {
      setError(err.response?.data?.error || t('auth.generic_error'));
    } finally {
      setBusy(false);
    }
  };

  const sendInvite = async (e) => {
    e.preventDefault();
    setError('');
    if (!invite.email.trim()) return;
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/api/team/invitations`, { ...invite, lang });
      setInvites([data, ...invites]);
      setInvite({ email: '', role: 'USER' });
    } catch (err) {
      setError(err.response?.data?.error || t('auth.generic_error'));
    } finally {
      setBusy(false);
    }
  };

  const steps = [
    { icon: Building2, label: t('onboarding.step_company') },
    { icon: Users, label: t('onboarding.step_team') },
    { icon: Rocket, label: t('onboarding.step_start') },
  ];

  const actions = [
    { icon: ClipboardList, title: t('onboarding.action_materiality'), sub: t('onboarding.action_materiality_sub'), to: '/app/materiality-assessment' },
    { icon: Database, title: t('onboarding.action_extract'), sub: t('onboarding.action_extract_sub'), to: '/app/data-extraction' },
    { icon: LayoutDashboard, title: t('onboarding.action_dashboard'), sub: t('onboarding.action_dashboard_sub'), to: '/app/dashboard' },
  ];

  return (
    <div className="auth-shell min-h-screen bg-[#f3f7f4] dark:bg-[#0e1a15] text-[#13261e] dark:text-[#e8f1ec] px-[max(5vw,16px)] py-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <BrandLogo variant="horizontal" className="h-9 w-auto" />
          <button type="button" onClick={() => finish()} className={cn(authLink, 'text-sm')}>{t('onboarding.skip')}</button>
        </div>

        <ol className="flex gap-2 mb-6" aria-label={t('onboarding.progress')}>
          {steps.map((s, i) => (
            <li key={s.label} className={cn('flex-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold',
              i === step ? 'bg-[#1F4335] text-white' : i < step ? 'bg-[#DCEFD9] text-[#1F4335]' : 'bg-white dark:bg-[#13231c] text-[#55665e] dark:text-[#9db3a8]')}
            >
              {i < step ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
              <span className="truncate">{s.label}</span>
            </li>
          ))}
        </ol>

        <div className="rounded-2xl bg-white dark:bg-[#13231c] border border-[#d5e0da] dark:border-[#26392f] p-6 sm:p-8">
          {step === 0 && (
            <>
              <h1 className="text-2xl font-extrabold tracking-[-0.02em] mb-1">{t('onboarding.company_title')}</h1>
              <p className="text-[#55665e] dark:text-[#9db3a8] mb-6">{t('onboarding.company_sub')}</p>
              <Field id="cname" label={t('auth.company_name')}>
                <input id="cname" className={inputClass} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
                <Field id="industry" label={t('auth.industry')}>
                  <select id="industry" className={inputClass} value={profile.industry} onChange={(e) => setProfile({ ...profile, industry: e.target.value })}>
                    <option value="">{t('auth.select')}</option>
                    {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                  </select>
                </Field>
                <Field id="country" label={t('auth.country')}>
                  <select id="country" className={inputClass} value={profile.country} onChange={(e) => setProfile({ ...profile, country: e.target.value })}>
                    <option value="">{t('auth.select')}</option>
                    {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
              </div>
              <div className="my-6">
                <CompanyLogoUploader basePath="/api/company" logoUrl={profile.logoUrl} onChange={(url) => setProfile({ ...profile, logoUrl: url })} />
              </div>
              <PrimaryButton type="button" disabled={busy} onClick={saveProfile}>{t('onboarding.continue')}</PrimaryButton>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="text-2xl font-extrabold tracking-[-0.02em] mb-1">{t('onboarding.team_title')}</h1>
              <p className="text-[#55665e] dark:text-[#9db3a8] mb-6">{t('onboarding.team_sub')}</p>
              <form onSubmit={sendInvite} className="flex flex-col sm:flex-row gap-2 mb-4" noValidate>
                <input type="email" placeholder="colleague@company.com" aria-label={t('auth.email')} className={cn(inputClass, 'flex-1')} value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
                <select aria-label={t('onboarding.role')} className={cn(inputClass, 'sm:w-40')} value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
                  <option value="USER">{t('onboarding.role_member')}</option>
                  <option value="COMPANY_ADMIN">{t('onboarding.role_admin')}</option>
                </select>
                <button type="submit" disabled={busy} className="min-h-[50px] px-5 rounded-xl border border-[#1F4335] dark:border-[#5EA36A] font-bold text-[#1F4335] dark:text-[#7cc489] hover:bg-[#1F4335]/5 disabled:opacity-60">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : t('onboarding.send_invite')}
                </button>
              </form>
              {invites.length > 0 && (
                <ul className="mb-6 divide-y divide-[#e3ebe6] dark:divide-[#26392f] rounded-xl border border-[#d5e0da] dark:border-[#26392f]">
                  {invites.map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <span className="truncate">{i.email}</span>
                      <span className="text-[#55665e] dark:text-[#9db3a8] whitespace-nowrap">{t('onboarding.invited')}</span>
                    </li>
                  ))}
                </ul>
              )}
              <PrimaryButton type="button" onClick={() => setStep(2)}>{invites.length ? t('onboarding.continue') : t('onboarding.later')}</PrimaryButton>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="text-2xl font-extrabold tracking-[-0.02em] mb-1">{t('onboarding.start_title')}</h1>
              <p className="text-[#55665e] dark:text-[#9db3a8] mb-6">{t('onboarding.start_sub')}</p>
              <div className="grid gap-3">
                {actions.map((a) => (
                  <button key={a.to} type="button" onClick={() => finish(a.to)} className="flex items-center gap-4 text-left rounded-xl border border-[#d5e0da] dark:border-[#26392f] p-4 hover:border-[#5EA36A] hover:bg-[#5EA36A]/5 transition-colors">
                    <span className="h-11 w-11 flex-none rounded-xl bg-[#DCEFD9] text-[#1F4335] flex items-center justify-center"><a.icon className="h-5 w-5" /></span>
                    <span>
                      <span className="block font-bold">{a.title}</span>
                      <span className="block text-sm text-[#55665e] dark:text-[#9db3a8]">{a.sub}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {error && <Notice tone="err">{error}</Notice>}
        </div>

        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className={cn(authLink, 'mt-4 text-sm inline-flex items-center gap-1')}>
            <X className="h-3.5 w-3.5 rotate-45" /> {t('onboarding.back')}
          </button>
        )}
      </div>
    </div>
  );
};

export default OnboardingPage;
