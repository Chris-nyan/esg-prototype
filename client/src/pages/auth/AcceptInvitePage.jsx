import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import AuthLayout, { AuthTitle, Field, PrimaryButton, Notice } from '@/components/auth/AuthLayout';
import { inputClass, authLink } from '@/components/auth/authStyles';
import { useTranslate } from '@/hooks/useTranslate';
import { useLanguage } from '@/context/LanguageContext';
import { saveSession, landingPath } from '@/lib/session';

const API = import.meta.env.VITE_API_URL;

const AcceptInvitePage = () => {
  const t = useTranslate();
  const { lang } = useLanguage();
  const { token } = useParams();
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | invalid
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`${API}/api/invitations/${token}`)
      .then(({ data }) => { setInvite(data); setState('ready'); })
      .catch(() => setState('invalid'));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) return setError(t('auth.fill_required'));
    if (password.length < 8) return setError(t('auth.password_rule'));
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/api/invitations/${token}/accept`, { name, password, lang });
      saveSession(data, invite.email);
      navigate(landingPath(data), { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || t('auth.generic_error'));
    } finally {
      setBusy(false);
    }
  };

  if (state === 'loading') return <AuthLayout><AuthTitle title={t('auth.loading')} /></AuthLayout>;
  if (state === 'invalid') {
    return (
      <AuthLayout>
        <AuthTitle title={t('auth.invite_invalid')} />
        <Notice tone="err">{t('auth.invite_invalid_sub')}</Notice>
        <p className="mt-6 text-sm"><Link to="/login" className={authLink}>{t('auth.back_to_signin')}</Link></p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthTitle title={t('auth.join_title').replace('{company}', invite.companyName)} sub={t('auth.join_sub').replace('{email}', invite.email)} />
      <form onSubmit={handleSubmit} noValidate>
        <Field id="name" label={t('auth.your_name')}>
          <input id="name" autoComplete="name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="password" label={t('auth.choose_password')} hint={t('auth.password_rule')}>
          <input id="password" type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" disabled={busy}>{busy ? t('auth.creating') : t('auth.join_button')}</PrimaryButton>
        {error && <Notice tone="err">{error}</Notice>}
      </form>
    </AuthLayout>
  );
};

export default AcceptInvitePage;
