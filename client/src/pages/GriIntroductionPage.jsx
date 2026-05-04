/* eslint-disable no-unused-vars */
import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslate } from "@/hooks/useTranslate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowLeft, ArrowRight, Globe2 } from "lucide-react";

const GriIntroductionPage = () => {
  const t = useTranslate();
  const navigate = useNavigate();
  const { id } = useParams();

  // Pulling the benefits array from translation
  const benefits = t('gri_intro.benefits') || [];

  return (
    <div className="space-y-8 pb-10 max-w-4xl mx-auto pt-4 transition-colors duration-300">
      
      {/* Back Button */}
      <Button 
        variant="ghost" 
        size="sm" 
        className="w-fit text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 -ml-2 rounded-lg transition-colors" 
        onClick={() => navigate(-1)}
      >
        <ArrowLeft className="h-4 w-4 mr-2" /> {t('gri_intro.back_btn') || "Back"}
      </Button>

      {/* Main Card */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none rounded-2xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
        
        {/* Top Gradient Header Area */}
        <div className="bg-gradient-to-b from-blue-50/80 to-white dark:from-slate-800/80 dark:to-slate-900 px-8 pt-12 pb-8 flex flex-col items-center text-center border-b border-slate-100 dark:border-slate-800 transition-colors">
          
          <div className="relative mb-6">
            <div className="w-20 h-20 bg-blue-600 dark:bg-blue-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20 dark:shadow-blue-900/30 rotate-3 transition-all hover:rotate-0 duration-300">
              <Globe2 className="h-10 w-10" />
            </div>
            <div className="absolute -bottom-3 -right-4 bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border border-blue-100 dark:border-slate-700 shadow-sm transition-colors">
              {t('gri_intro.badge') || "Framework"}
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mb-3 transition-colors">
            {t('gri_intro.title') || "GRI Standards"}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 max-w-xl text-base leading-relaxed transition-colors">
            {t('gri_intro.description') || "The Global Reporting Initiative (GRI) Standards are the world's most widely used framework for sustainability reporting."}
          </p>
        </div>

        <CardContent className="p-8 sm:p-12">
          
          {/* Benefits List */}
          <div className="space-y-6 max-w-2xl mx-auto mb-10 text-left">
            {Array.isArray(benefits) && benefits.map((text, index) => (
              <div key={index} className="flex items-start gap-4 p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border border-transparent hover:border-slate-100 dark:hover:border-slate-800">
                <CheckCircle2 className="text-blue-600 dark:text-blue-400 h-6 w-6 shrink-0 mt-0.5 transition-colors" />
                <p className="text-slate-700 dark:text-slate-300 font-medium leading-relaxed transition-colors">
                  {text}
                </p>
              </div>
            ))}
          </div>

          {/* CTA Button */}
          <div className="flex justify-center pt-6 border-t border-slate-100 dark:border-slate-800 transition-colors">
            <Button
              onClick={() => navigate(`/app/report/${id}/gri/setup`)}
              className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white px-8 h-12 rounded-xl text-base font-semibold shadow-md shadow-blue-600/20 transition-all group"
            >
              {t('gri_intro.action_btn') || "Get Started with GRI"}
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>

        </CardContent>
      </Card>
    </div>
  );
};

export default GriIntroductionPage;