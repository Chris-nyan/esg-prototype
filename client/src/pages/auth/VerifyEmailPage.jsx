import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import AuthLayout, { AuthTitle, Notice } from '@/components/auth/AuthLayout';
import { authLink } from '@/components/auth/authStyles';
import { useTranslate } from '@/hooks/useTranslate';
import { saveSession, landingPath } from '@/lib/session';

const API = import.meta.env.VITE_API_URL;

// /verify-email/:token — confirms the address, signs the user in, sends them to onboarding.
const VerifyEmailPage = () => {
  const t = useTranslate();
  const { token } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState('working'); // working | failed
  const ran = useRef(false); // StrictMode runs effects twice; the token is single-use

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    axios.post(`${API}/api/auth/verify-email`, { token })
      .then(({ data }) => { saveSession(data); navigate(landingPath(data), { replace: true }); })
      .catch(() => setState('failed'));
  }, [token, navigate]);

  return (
    <AuthLayout>
      {state === 'working' ? (
        <AuthTitle title={t('auth.verifying')} sub={t('auth.verifying_sub')} />
      ) : (
        <>
          <AuthTitle title={t('auth.link_invalid')} />
          <Notice tone="err">{t('auth.link_invalid_sub')}</Notice>
          <p className="mt-6 text-sm"><Link to="/login" className={authLink}>{t('auth.back_to_signin')}</Link></p>
        </>
      )}
    </AuthLayout>
  );
};

export default VerifyEmailPage;
