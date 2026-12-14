import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Mail, Loader2, X, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslate } from '@/hooks/useTranslate';
import { useLanguage } from '@/context/LanguageContext';

const API = import.meta.env.VITE_API_URL;

// Invite teammates by email (they set their own password via the emailed link) + pending list.
// Sits beside the existing "add member with password" flow on the Team page.
const TeamInvitations = () => {
  const t = useTranslate();
  const { lang } = useLanguage();
  const [pending, setPending] = useState([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('USER');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const load = () => axios.get(`${API}/api/team/invitations`).then((r) => setPending(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const send = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setMessage({ type: '', text: '' });
    try {
      await axios.post(`${API}/api/team/invitations`, { email, role, lang });
      setMessage({ type: 'ok', text: t('team.invite_sent').replace('{email}', email) });
      setEmail('');
      load();
    } catch (err) {
      setMessage({ type: 'err', text: err.response?.data?.error || t('auth.generic_error') });
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id) => {
    try {
      await axios.delete(`${API}/api/team/invitations/${id}`);
      load();
    } catch (err) {
      setMessage({ type: 'err', text: err.response?.data?.error || t('auth.generic_error') });
    }
  };

  const field = 'h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 dark:text-slate-200 px-3 text-sm';

  return (
    <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120] rounded-2xl">
      <CardContent className="p-5 space-y-4">
        <div>
          <h2 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"><Mail className="h-4 w-4 text-blue-600" />{t('team.invite_title')}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t('team.invite_sub')}</p>
        </div>
        <form onSubmit={send} className="flex flex-col sm:flex-row gap-2" noValidate>
          <input type="email" required placeholder="colleague@company.com" aria-label={t('auth.email')} className={`${field} flex-1`} value={email} onChange={(e) => setEmail(e.target.value)} />
          <select aria-label={t('onboarding.role')} className={`${field} sm:w-40`} value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="USER">{t('onboarding.role_member')}</option>
            <option value="COMPANY_ADMIN">{t('onboarding.role_admin')}</option>
          </select>
          <Button type="submit" disabled={busy} className="h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Send className="h-4 w-4 mr-2" />{t('onboarding.send_invite')}</>}
          </Button>
        </form>
        {message.text && (
          <p className={message.type === 'err' ? 'text-sm text-red-600 dark:text-red-400' : 'text-sm text-emerald-700 dark:text-emerald-400'}>{message.text}</p>
        )}
        {pending.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">{t('team.pending')}</p>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
              {pending.map((inv) => (
                <li key={inv.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="flex-1 truncate text-slate-800 dark:text-slate-200">{inv.email}</span>
                  <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">{inv.role === 'COMPANY_ADMIN' ? t('onboarding.role_admin') : t('onboarding.role_member')}</span>
                  <span className="hidden sm:inline text-slate-400 whitespace-nowrap">{t('team.expires')} {new Date(inv.expiresAt).toLocaleDateString()}</span>
                  <button type="button" onClick={() => revoke(inv.id)} aria-label={t('team.revoke')} title={t('team.revoke')} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TeamInvitations;
