import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import AuthLayout, { AuthTitle, Field, PrimaryButton, Notice } from '@/components/auth/AuthLayout';
import { inputClass, authLink } from '@/components/auth/authStyles';
import { useTranslate } from '@/hooks/useTranslate';
import { useLanguage } from '@/context/LanguageContext';
import { INDUSTRIES, COUNTRIES } from '@/lib/companyOptions';

const API = import.meta.env.VITE_API_URL;

const SignupPage = () => {
  const t = useTranslate();
  const { lang } = useLanguage();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', password: '', companyName: '', industry: '', country: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null); // { email, emailSent }
  const [resent, setResent] = useState(false);
  const [trialDays, setTrialDays] = useState(14);
  const plan = params.get('plan'); // from /pricing: remembered so Billing can preselect later

  useEffect(() => {
    axios.get(`${API}/api/billing/plans`).then((r) => setTrialDays(r.data.trialDays || 14)).catch(() => {});
    if (plan) { try { localStorage.setItem('signupPlan', plan); } catch { /* ignore */ } }
  }, [plan]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.companyName.trim() || !form.email.trim()) return setError(t('auth.fill_required'));
    if (form.password.length < 8) return setError(t('auth.password_rule'));
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/api/auth/signup`, { ...form, lang });
      setDone(data);
    } catch (err) {
      const res = err.response;
      if (res?.data?.code === 'EMAIL_TAKEN') setError(t('auth.email_taken'));
      else setError(res?.data?.error || t('auth.generic_error'));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try { await axios.post(`${API}/api/auth/resend-verification`, { email: done.email, lang }); } catch { /* generic */ }
    setResent(true);
  };

  if (done) {
    return (
      <AuthLayout>
        <AuthTitle title={t('auth.check_inbox')} sub={t('auth.check_inbox_sub').replace('{email}', done.email)} />
        {!done.emailSent && <Notice tone="err">{t('auth.email_send_failed')}</Notice>}
        <p className="mt-4 text-sm text-[#55665e] dark:text-[#9db3a8]">
          {t('auth.no_email')}{' '}
          {resent ? <span className="font-semibold">{t('auth.verification_resent')}</span>
            : <button type="button" onClick={resend} className={authLink}>{t('auth.resend_link')}</button>}
        </p>
        <p className="mt-6 text-sm"><Link to="/login" state={{ email: done.email }} className={authLink}>{t('auth.back_to_signin')}</Link></p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthTitle title={t('auth.signup_title')} sub={t('auth.signup_sub').replace('{days}', trialDays)} />
      <form onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
          <Field id="name" label={t('auth.your_name')}>
            <input id="name" autoComplete="name" className={inputClass} value={form.name} onChange={set('name')} />
          </Field>
          <Field id="companyName" label={t('auth.company_name')}>
            <input id="companyName" autoComplete="organization" className={inputClass} value={form.companyName} onChange={set('companyName')} />
          </Field>
        </div>
        <Field id="email" label={t('auth.email')}>
          <input id="email" type="email" autoComplete="email" placeholder="you@company.com" className={inputClass} value={form.email} onChange={set('email')} />
        </Field>
        <Field id="password" label={t('auth.password')} hint={t('auth.password_rule')}>
          <input id="password" type="password" autoComplete="new-password" className={inputClass} value={form.password} onChange={set('password')} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
          <Field id="industry" label={t('auth.industry')}>
            <select id="industry" className={inputClass} value={form.industry} onChange={set('industry')}>
              <option value="">{t('auth.select')}</option>
              {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </Field>
          <Field id="country" label={t('auth.country')}>
            <select id="country" className={inputClass} value={form.country} onChange={set('country')}>
              <option value="">{t('auth.select')}</option>
              {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>
        <PrimaryButton type="submit" disabled={busy}>{busy ? t('auth.creating') : t('auth.create_account')}</PrimaryButton>
        {error && <Notice tone="err">{error}</Notice>}
        <p className="mt-4 text-xs text-[#55665e] dark:text-[#9db3a8]">{t('auth.no_card')}</p>
      </form>
      <p className="mt-6 text-sm text-[#55665e] dark:text-[#9db3a8]">
        {t('auth.have_account')} <Link to="/login" className={authLink}>{t('auth.signin')}</Link>
        {' · '}<Link to="/pricing" className={authLink}>{t('auth.see_pricing')}</Link>
      </p>
    </AuthLayout>
  );
};

export default SignupPage;
