/* eslint-disable no-unused-vars */
import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslate } from "@/hooks/useTranslate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowLeft, ArrowRight, TrendingUp } from "lucide-react";

const SasbIntroductionPage = () => {
  const t = useTranslate();
  const navigate = useNavigate();
  const { id } = useParams();

  // Pulling the benefits array from translation
  const benefits = t('sasb_intro.benefits') || [];

  return (
    <div className="space-y-8 pb-10 max-w-4xl mx-auto pt-4 transition-colors duration-300">
      
      {/* Back Button */}
      <Button 
        variant="ghost" 
        size="sm" 
        className="w-fit text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 -ml-2 rounded-lg transition-colors" 
        onClick={() => navigate(-1)}
      >
        <ArrowLeft className="h-4 w-4 mr-2" /> {t('sasb_intro.back_btn') || "Back"}
      </Button>

      {/* Main Card */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none rounded-2xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
        
        {/* Top Gradient Header Area */}
        <div className="bg-gradient-to-b from-indigo-50/80 to-white dark:from-slate-800/80 dark:to-slate-900 px-8 pt-12 pb-8 flex flex-col items-center text-center border-b border-slate-100 dark:border-slate-800 transition-colors">
          
          <div className="relative mb-6">
            <div className="w-20 h-20 bg-indigo-600 dark:bg-indigo-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-600/20 dark:shadow-indigo-900/30 -rotate-3 transition-transform hover:rotate-0 duration-300">
              <TrendingUp className="h-10 w-10" />
            </div>
            <div className="absolute -bottom-3 -right-2 bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-400 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border border-indigo-100 dark:border-slate-700 shadow-sm transition-colors">
              {t('sasb_intro.badge') || "Framework"}
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mb-3 text-center transition-colors">
            {t('sasb_intro.title') || "SASB Standards"}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 max-w-xl text-base leading-relaxed text-center transition-colors">
            {t('sasb_intro.description') || "The Sustainability Accounting Standards Board (SASB) standards focus on financially material sustainability information."}
          </p>
        </div>

        <CardContent className="p-8 sm:p-12">
          
          {/* Benefits List */}
          <div className="space-y-6 max-w-2xl mx-auto mb-10 text-left">
            {Array.isArray(benefits) && benefits.map((text, index) => (
              <div key={index} className="flex items-start gap-4 p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border border-transparent hover:border-slate-100 dark:hover:border-slate-800">
                <CheckCircle2 className="text-indigo-600 dark:text-indigo-400 h-6 w-6 shrink-0 mt-0.5 transition-colors" />
                <p className="text-slate-700 dark:text-slate-300 font-medium leading-relaxed transition-colors">
                  {text}
                </p>
              </div>
            ))}
          </div>

          {/* CTA Button */}
          <div className="flex justify-center pt-6 border-t border-slate-100 dark:border-slate-800 transition-colors">
            <Button
              onClick={() => navigate(`/app/report/${id}/sasb/setup`)}
              className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white px-8 h-12 rounded-xl text-base font-semibold shadow-md shadow-indigo-600/20 transition-all group"
            >
              {t('sasb_intro.action_btn') || "Get Started with SASB"}
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>

        </CardContent>
      </Card>
    </div>
  );
};

export default SasbIntroductionPage;