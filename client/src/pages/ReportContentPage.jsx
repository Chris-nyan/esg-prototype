/* eslint-disable no-unused-vars */
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslate } from "@/hooks/useTranslate";
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { 
  AlignLeft, 
  LayoutTemplate, 
  ArrowRight, 
  ArrowLeft,
  Loader2,
  Type
} from "lucide-react";
import { cn } from "@/lib/utils";

const ReportContentPage = () => {
  const t = useTranslate();
  const { id } = useParams();
  const navigate = useNavigate();

  const [enableIntro, setEnableIntro] = useState(true);
  const [introText, setIntroText] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleNext = async () => {
    setIsSaving(true);
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/api/reports/${id}/content`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          introductionEnabled: enableIntro,
          introduction: introText,
        }),
      });

      navigate(`/app/report/${id}/preview`);
    } catch (err) {
      console.error(err);
      alert(t('report_content.alerts.save_failed'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-24 selection:bg-blue-100 selection:text-blue-900">
      <ReportWorkflowHeader currentStep={1} />

      <main className="max-w-4xl mx-auto px-6 py-12 text-left">
        
        {/* Page Header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-widest border border-blue-200">
            <LayoutTemplate className="h-3.5 w-3.5" /> {t('report_content.badge')}
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('report_content.title')}
          </h1>
          <p className="text-slate-500 mt-2 text-lg max-w-2xl">
            {t('report_content.subtitle')}
          </p>
        </div>

        {/* Configuration Card */}
        <Card className="rounded-3xl shadow-xl shadow-slate-200/40 border border-slate-200 overflow-hidden bg-white">
          <CardContent className="p-0">
            
            {/* Setting Row: Introduction Toggle */}
            <div className="p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-100 text-blue-700 rounded-xl shrink-0">
                  <AlignLeft className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">{t('report_content.executive_intro.title')}</h2>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed max-w-md">
                    {t('report_content.executive_intro.description')}
                  </p>
                </div>
              </div>

              {/* Premium Animated Toggle Switch */}
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={enableIntro}
                  onChange={() => setEnableIntro(!enableIntro)}
                  className="sr-only peer"
                />
                <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-6 peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-600 shadow-inner"></div>
                <span className="ml-3 text-sm font-bold text-slate-700 uppercase tracking-wider w-8">
                  {enableIntro ? t('report_content.executive_intro.toggle_on') : t('report_content.executive_intro.toggle_off')}
                </span>
              </label>
            </div>

            {/* Textarea Editor Section */}
            <div className={cn(
              "transition-all duration-500 overflow-hidden",
              enableIntro ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0"
            )}>
              <div className="p-8 sm:p-10">
                <div className="flex items-center gap-2 mb-4">
                  <Type className="h-4 w-4 text-slate-400" />
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                    {t('report_content.editor.label')}
                  </label>
                </div>
                
                <div className="relative group">
                  <Textarea
                    value={introText}
                    onChange={(e) => setIntroText(e.target.value)}
                    placeholder={t('report_content.editor.placeholder')}
                    className="w-full bg-slate-50 border-2 border-slate-100 focus-visible:bg-white rounded-2xl p-6 min-h-[250px] text-base text-slate-700 leading-relaxed resize-y focus-visible:ring-0 focus-visible:border-blue-400 shadow-inner transition-all placeholder:text-slate-400"
                  />
                  <div className="absolute bottom-4 right-6 opacity-0 group-focus-within:opacity-100 transition-opacity">
                    <span className="text-xs font-medium text-slate-400">
                      {introText.trim().length > 0 
                        ? t('report_content.editor.word_count', { count: introText.trim().split(/\s+/).length }) 
                        : t('report_content.editor.drafting')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

          </CardContent>
        </Card>

      </main>

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 md:left-[280px] right-0 bg-white/90 backdrop-blur-md border-t border-slate-200 px-6 sm:px-10 py-4 flex justify-between items-center z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl px-4 font-semibold transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> {t('report_content.actions.back')}
        </Button>

        <Button
          onClick={handleNext}
          disabled={isSaving || (enableIntro && !introText.trim())}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 sm:px-8 h-12 rounded-xl text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 transition-all group disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-5 w-5 mr-2 animate-spin" /> {t('report_content.actions.generating')}
            </>
          ) : (
            <>
              <span className="hidden sm:inline">{t('report_content.actions.continue')}</span>
              <span className="sm:hidden">{t('report_content.actions.preview_mobile')}</span>
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </Button>
      </div>

    </div>
  );
};

export default ReportContentPage;