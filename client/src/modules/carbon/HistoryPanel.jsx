import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { carbonApi, errMsg } from './api';
import { useCarbonT } from './i18n';

// Append-only change log for the inventory (newest first).
const HistoryPanel = ({ inventory, refreshKey }) => {
  const t = useCarbonT();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { carbonApi.changes(inventory.id).then(setRows).catch((err) => setError(errMsg(err, t('error')))); }, [inventory.id, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!rows) return <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />;
  if (!rows.length) return <p className="text-sm text-slate-500">{t('history_empty')}</p>;
  return (
    <ol className="relative border-l border-slate-200 dark:border-slate-800 ml-2 space-y-4">
      {rows.map((r) => (
        <li key={r.id} className="ml-4">
          <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-emerald-600 ring-4 ring-white dark:ring-[#0B1120]" />
          <p className="text-sm text-slate-900 dark:text-slate-100">{r.summary}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(r.createdAt).toLocaleString()} · {t('by')} {r.actorEmail || '—'}</p>
        </li>
      ))}
    </ol>
  );
};

export default HistoryPanel;
