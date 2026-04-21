/* eslint-disable no-unused-vars */
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslate } from "@/hooks/useTranslate";
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, BookOpen, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const ReportInfoPage = () => {
  const t = useTranslate();
  const navigate = useNavigate();
  const { id, framework } = useParams();

  const normalizedFramework = framework?.toLowerCase();
  
  // Dynamically load slides from translation file
  const slides = normalizedFramework === "gri" 
    ? t('report_info.gri_slides', { returnObjects: true }) 
    : normalizedFramework === "sasb" 
    ? t('report_info.sasb_slides', { returnObjects: true }) 
    : [];

  const [page, setPage] = useState(0);

  const nextPage = () => {
    if (page < slides.length - 1) setPage(page + 1);
  };

  const prevPage = () => {
    if (page > 0) setPage(page - 1);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col pb-24 selection:bg-blue-100 selection:text-blue-900">
      
      <ReportWorkflowHeader currentStep={0} />

      <main className="flex-1 w-full max-w-4xl mx-auto px-6 py-8 flex flex-col h-full">
        
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-widest border border-blue-200">
              <BookOpen className="h-3.5 w-3.5" />
              {t('report_info.guidebook_title', { framework: normalizedFramework?.toUpperCase() })}
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {t('report_info.main_title')}
            </h1>
          </div>
          <div className="text-sm font-semibold text-slate-500 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
            {t('report_info.slide_counter', { current: page + 1, total: slides.length })}
          </div>
        </div>

        <Card className="flex-1 bg-white border-slate-200 shadow-xl shadow-slate-200/40 rounded-2xl overflow-hidden flex flex-col min-h-[500px]">
          
          <div className="bg-slate-50/80 border-b border-slate-100 px-8 py-6 flex items-start gap-4 text-left">
            <div className="p-3 bg-white rounded-xl shadow-sm border border-slate-200 text-blue-600 shrink-0">
              <Info className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 leading-tight pt-1">
              {slides[page]?.title}
            </h2>
          </div>

          <CardContent className="p-8 md:p-12 flex-1 overflow-y-auto text-left">
            <div key={page} className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="space-y-6 text-slate-600 text-[17px] leading-relaxed">
                {slides[page]?.content.split('\n\n').map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>
          </CardContent>

          <div className="bg-white border-t border-slate-100 px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-6">
            
            <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-start">
              <Button
                variant="outline"
                onClick={prevPage}
                disabled={page === 0}
                className="h-11 px-5 rounded-xl border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> {t('report_info.buttons.previous')}
              </Button>
              <Button
                onClick={nextPage}
                disabled={page === slides.length - 1}
                className="h-11 px-5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 border border-transparent font-semibold"
              >
                {t('report_info.buttons.next')} <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>

            <div className="flex items-center gap-2">
              {Array.isArray(slides) && slides.map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "h-2 rounded-full transition-all duration-300",
                    i === page ? "w-8 bg-blue-600" : "w-2 bg-slate-200"
                  )}
                />
              ))}
            </div>

          </div>
        </Card>

      </main>

      <div className="fixed bottom-0 left-0 md:left-[280px] right-0 bg-white/90 backdrop-blur-md border-t border-slate-200 px-6 sm:px-10 py-4 flex justify-between items-center z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl px-4 font-semibold"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> {t('report_info.buttons.back')}
        </Button>

        <Button
          onClick={() => navigate(`/app/report/${id}/${normalizedFramework}/setup/select-disclosures`)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 sm:px-8 h-12 rounded-xl text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 transition-all group"
        >
          <span className="hidden sm:inline">{t('report_info.buttons.continue')}</span>
          <span className="sm:hidden">{t('report_info.buttons.next_step_mobile')}</span>
          <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
        </Button>
      </div>

    </div>
  );
};

export default ReportInfoPage;