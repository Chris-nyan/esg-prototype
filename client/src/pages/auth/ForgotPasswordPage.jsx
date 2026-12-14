import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import AuthLayout, { AuthTitle, Field, PrimaryButton, Notice } from '@/components/auth/AuthLayout';
import { inputClass, authLink } from '@/components/auth/authStyles';
import { useTranslate } from '@/hooks/useTranslate';
import { useLanguage } from '@/context/LanguageContext';

const API = import.meta.env.VITE_API_URL;

const ForgotPasswordPage = () => {
  const t = useTranslate();
  const { lang } = useLanguage();
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) return setError(t('auth.need_email'));
    setBusy(true);
    try {
      await axios.post(`${API}/api/auth/forgot-password`, { email, lang });
      setSent(true);
    } catch (err) {
      setError(err.response?.status === 429 ? (err.response.data?.error || t('auth.too_many')) : t('auth.generic_error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <AuthTitle title={t('auth.reset_title')} sub={t('auth.reset_sub')} />
      {sent ? (
        <Notice>{t('auth.reset_sent')}</Notice>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <Field id="email" label={t('auth.email')}>
            <input id="email" type="email" autoComplete="email" placeholder="you@company.com" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <PrimaryButton type="submit" disabled={busy}>{t('auth.send_reset')}</PrimaryButton>
          {error && <Notice tone="err">{error}</Notice>}
        </form>
      )}
      <p className="mt-6 text-sm"><Link to="/login" state={{ email }} className={authLink}>{t('auth.back_to_signin')}</Link></p>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
