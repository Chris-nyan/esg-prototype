/* eslint-disable no-unused-vars */
import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslate } from "@/hooks/useTranslate";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Globe2, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

const ReportFrameworkPage = () => {
  const t = useTranslate();
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="space-y-8 pb-10 max-w-5xl mx-auto pt-4 transition-colors duration-300">
      
      {/* Header & Back Button */}
      <div className="flex flex-col gap-3 text-left">
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-fit text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 -ml-2 rounded-lg transition-colors" 
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> {t('framework_selection.back_btn') || "Back"}
        </Button>
        
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-3 transition-colors">
            {t('framework_selection.title') || "Select Framework"}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-2xl leading-relaxed transition-colors">
            {t('framework_selection.subtitle') || "Choose the sustainability reporting framework for your final document."}
          </p>
        </div>
      </div>

      {/* Framework Selection Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">

        {/* Option 1: GRI */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ duration: 0.2 }}
          onClick={() => navigate(`/app/report/${id}/gri`)}
          className="cursor-pointer group h-full"
        >
          <Card className="h-full bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-500 hover:shadow-xl hover:shadow-blue-900/5 dark:hover:shadow-blue-900/20 transition-all overflow-hidden relative rounded-2xl flex flex-col">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-blue-600 dark:bg-blue-500 group-hover:h-2 transition-all"></div>
            
            <CardContent className="p-8 flex flex-col flex-1 text-left">
              <div className="flex justify-between items-start mb-6">
                <div className="w-14 h-14 flex items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800/50 text-blue-600 dark:text-blue-400 shadow-sm transition-colors">
                  <Globe2 className="h-7 w-7" />
                </div>
                <span className="px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[10px] font-bold uppercase tracking-wider rounded-full border border-blue-100 dark:border-blue-800/50 transition-colors">
                  {t('framework_selection.gri.badge') || "Global"}
                </span>
              </div>

              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2 transition-colors">
                {t('framework_selection.gri.title') || "GRI Standards"}
              </h3>
              
              <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-8 flex-1 transition-colors">
                {t('framework_selection.gri.description') || "Global Reporting Initiative framework. Best for comprehensive stakeholder reporting on economic, environmental, and social impacts."}
              </p>

              <div className="flex items-center text-sm font-semibold text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors mt-auto">
                {t('framework_selection.gri.action') || "Select GRI"}
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Option 2: SASB */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ duration: 0.2 }}
          onClick={() => navigate(`/app/report/${id}/sasb`)}
          className="cursor-pointer group h-full"
        >
          <Card className="h-full bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500 hover:shadow-xl hover:shadow-indigo-900/5 dark:hover:shadow-indigo-900/20 transition-all overflow-hidden relative rounded-2xl flex flex-col">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-indigo-600 dark:bg-indigo-500 group-hover:h-2 transition-all"></div>
            
            <CardContent className="p-8 flex flex-col flex-1 text-left">
              <div className="flex justify-between items-start mb-6">
                <div className="w-14 h-14 flex items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-100 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400 shadow-sm transition-colors">
                  <TrendingUp className="h-7 w-7" />
                </div>
                <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold uppercase tracking-wider rounded-full border border-indigo-100 dark:border-indigo-800/50 transition-colors">
                  {t('framework_selection.sasb.badge') || "Industry"}
                </span>
              </div>

              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2 transition-colors">
                {t('framework_selection.sasb.title') || "SASB Standards"}
              </h3>
              
              <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-8 flex-1 transition-colors">
                {t('framework_selection.sasb.description') || "Sustainability Accounting Standards Board. Best for communicating financially-material sustainability information to investors."}
              </p>

              <div className="flex items-center text-sm font-semibold text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors mt-auto">
                {t('framework_selection.sasb.action') || "Select SASB"}
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

      </div>
    </div>
  );
};

export default ReportFrameworkPage;