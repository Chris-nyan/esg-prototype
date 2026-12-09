import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import AuthLayout, { AuthTitle, Field, PrimaryButton, Notice } from '@/components/auth/AuthLayout';
import { inputClass, authLink } from '@/components/auth/authStyles';
import { useTranslate } from '@/hooks/useTranslate';
import { saveSession, landingPath } from '@/lib/session';

const API = import.meta.env.VITE_API_URL;

const ResetPasswordPage = () => {
  const t = useTranslate();
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError(t('auth.password_rule'));
    if (password !== confirm) return setError(t('auth.passwords_differ'));
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/api/auth/reset-password`, { token, password });
      saveSession(data);
      navigate(landingPath(data), { replace: true });
    } catch (err) {
      if (err.response?.data?.code === 'INVALID_TOKEN') setInvalid(true);
      else setError(err.response?.data?.error || t('auth.generic_error'));
    } finally {
      setBusy(false);
    }
  };

  if (invalid) {
    return (
      <AuthLayout>
        <AuthTitle title={t('auth.link_invalid')} />
        <Notice tone="err">{t('auth.link_invalid_sub')}</Notice>
        <p className="mt-6 text-sm"><Link to="/forgot-password" className={authLink}>{t('auth.request_new_link')}</Link></p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthTitle title={t('auth.new_password_title')} sub={t('auth.password_rule')} />
      <form onSubmit={handleSubmit} noValidate>
        <Field id="password" label={t('auth.new_password')}>
          <input id="password" type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field id="confirm" label={t('auth.confirm_password')}>
          <input id="confirm" type="password" autoComplete="new-password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" disabled={busy}>{t('auth.save_password')}</PrimaryButton>
        {error && <Notice tone="err">{error}</Notice>}
      </form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
