import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Loader2, ClipboardCheck, Target, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useTranslate } from '@/hooks/useTranslate';
import { cn } from '@/lib/utils';

// "New report" choice: base the report on an existing assessment (survey) — straight into the
// existing report wizard at /app/report/:surveyId — or start a new materiality assessment.
const NewReportDialog = ({ open, onOpenChange }) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const [surveys, setSurveys] = useState(null);
  const [selected, setSelected] = useState('');

  useEffect(() => {
    if (!open) return;
    setSurveys(null);
    axios.get(`${import.meta.env.VITE_API_URL}/api/surveys`)
      .then(({ data }) => { setSurveys(data); setSelected(data[0]?.id || ''); })
      .catch(() => setSurveys([]));
  }, [open]);

  const go = (path) => { onOpenChange(false); navigate(path); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg dark:bg-slate-900 dark:border-slate-800">
        <DialogHeader>
          <DialogTitle className="dark:text-slate-100">{t('reports.new_title')}</DialogTitle>
          <DialogDescription>{t('reports.new_sub')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-blue-600" />{t('reports.from_survey')}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t('reports.from_survey_sub')}</p>
            {surveys === null && <Loader2 className="h-5 w-5 animate-spin text-blue-600 mt-3" />}
            {surveys && !surveys.length && <p className="text-sm text-slate-500 dark:text-slate-400 mt-3">{t('reports.no_surveys')}</p>}
            {surveys && surveys.length > 0 && (
              <>
                <ul className="mt-3 max-h-56 overflow-y-auto space-y-1.5" role="radiogroup" aria-label={t('reports.from_survey')}>
                  {surveys.map((s) => {
                    const responded = (s.recipients || []).filter((r) => r.isSubmitted).length;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={selected === s.id}
                          onClick={() => setSelected(s.id)}
                          className={cn('w-full text-left rounded-lg px-3 py-2 text-sm border transition-colors',
                            selected === s.id ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800')}
                        >
                          <span className="block font-medium text-slate-900 dark:text-slate-100 truncate">{s.title || new Date(s.createdAt).toLocaleDateString()}</span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">
                            {new Date(s.createdAt).toLocaleDateString()} · {responded}/{(s.recipients || []).length} {t('reports.responses')}{s.framework ? ` · ${String(s.framework).toUpperCase()}` : ''}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <Button className="mt-3 w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white" disabled={!selected} onClick={() => go(`/app/report/${selected}`)}>
                  {t('reports.continue_btn')}<ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </>
            )}
          </div>

          <button type="button" onClick={() => go('/app/materiality-assessment')} className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 p-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2"><Target className="h-4 w-4 text-emerald-600" />{t('reports.start_new')}</span>
            <span className="block text-sm text-slate-500 dark:text-slate-400 mt-1">{t('reports.start_new_sub')}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NewReportDialog;
