import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight } from 'lucide-react';
import AuthLayout, { AuthTitle, Field, PrimaryButton, Notice } from '@/components/auth/AuthLayout';
import { inputClass, authLink } from '@/components/auth/authStyles';
import { useTranslate } from '@/hooks/useTranslate';
import { useLanguage } from '@/context/LanguageContext';
import { saveSession, landingPath } from '@/lib/session';

const API = import.meta.env.VITE_API_URL;

const LoginPage = () => {
  const t = useTranslate();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [unverified, setUnverified] = useState(null); // email awaiting verification
  const [resent, setResent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnverified(null);
    if (!email.trim() || !password) return setError(t('auth.need_credentials'));
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/api/auth/login`, { email, password, lang });
      saveSession(data, email.trim().toLowerCase());
      navigate(landingPath(data));
    } catch (err) {
      const res = err.response;
      if (res?.status === 403 && res.data?.code === 'EMAIL_NOT_VERIFIED') setUnverified(res.data.email || email);
      else if (res?.status === 429) setError(res.data?.error || t('auth.too_many'));
      else if (res?.status === 401) setError(t('auth.invalid_credentials'));
      else setError(t('auth.generic_error'));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try { await axios.post(`${API}/api/auth/resend-verification`, { email: unverified, lang }); } catch { /* always generic */ }
    setResent(true);
  };

  return (
    <AuthLayout>
      <AuthTitle title={t('auth.signin_title')} sub={t('auth.signin_sub')} />
      <form onSubmit={handleSubmit} noValidate>
        <Field id="email" label={t('auth.email')}>
          <input id="email" type="email" autoComplete="email" placeholder="you@company.com" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="password" label={t('auth.password')}>
          <div className="relative">
            <input id="password" type={showPw ? 'text' : 'password'} autoComplete="current-password" className={`${inputClass} pr-16`} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-1.5 bottom-1.5 h-[38px] px-3 rounded-[9px] text-sm font-semibold text-[#55665e] dark:text-[#9db3a8] hover:bg-black/5 dark:hover:bg-white/5">
              {showPw ? t('auth.hide') : t('auth.show')}
            </button>
          </div>
        </Field>
        <div className="flex justify-end -mt-1 mb-6 text-sm">
          <Link to="/forgot-password" state={{ email }} className={authLink}>{t('auth.forgot')}</Link>
        </div>
        <PrimaryButton type="submit" disabled={busy}>{busy ? t('auth.signing_in') : t('auth.signin')}</PrimaryButton>
        {error && <Notice tone="err">{error}</Notice>}
        {unverified && (
          <Notice tone="err">
            {t('auth.not_verified')}{' '}
            {resent ? <span className="font-semibold">{t('auth.verification_resent')}</span>
              : <button type="button" onClick={resend} className={authLink}>{t('auth.resend_link')}</button>}
          </Notice>
        )}
      </form>
      <p className="mt-6 text-sm text-[#55665e] dark:text-[#9db3a8]">
        {t('auth.no_account')} <Link to="/signup" className={authLink}>{t('auth.start_trial')}</Link>
      </p>
      <Link
        to="/pricing"
        className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#d5e0da] dark:border-[#26392f] px-4 py-3.5 hover:border-[#5EA36A] hover:bg-[#5EA36A]/5 transition-colors"
      >
        <span>
          <span className="block text-sm font-bold">{t('auth.view_plans')}</span>
          <span className="block text-xs text-[#55665e] dark:text-[#9db3a8]">{t('auth.view_plans_sub')}</span>
        </span>
        <ArrowRight className="h-5 w-5 flex-none text-[#2f7a45] dark:text-[#7cc489]" />
      </Link>
    </AuthLayout>
  );
};

export default LoginPage;
