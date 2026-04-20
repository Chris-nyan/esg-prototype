import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Globe2, TrendingUp, LayoutTemplate } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const ReportFrameworkPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="space-y-8 pb-10 max-w-5xl mx-auto pt-4">
      
      {/* Header & Back Button */}
      <div className="flex flex-col gap-3">
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-fit text-slate-500 hover:text-slate-900 hover:bg-slate-100 -ml-2 rounded-lg transition-colors" 
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
        </Button>
        
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            Select a Reporting Framework
          </h1>
          <p className="text-slate-500 mt-2 max-w-2xl leading-relaxed">
            Frameworks dictate how your sustainability data is structured and disclosed. Choose the standard that best aligns with your organization's regulatory needs and stakeholder expectations.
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
          <Card className="h-full bg-white border-slate-200 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-900/5 transition-all overflow-hidden relative rounded-2xl flex flex-col">
            {/* Top Accent Line */}
            <div className="absolute top-0 left-0 w-full h-1.5 bg-blue-600 group-hover:h-2 transition-all"></div>
            
            <CardContent className="p-8 flex flex-col flex-1">
              <div className="flex justify-between items-start mb-6">
                <div className="w-14 h-14 flex items-center justify-center rounded-xl bg-blue-50 border border-blue-100 text-blue-600 shadow-sm">
                  <Globe2 className="h-7 w-7" />
                </div>
                <span className="px-3 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider rounded-full border border-blue-100">
                  Industry Standard
                </span>
              </div>

              <h3 className="text-2xl font-bold text-slate-900 mb-2">
                GRI Standards
              </h3>
              
              <p className="text-slate-500 text-sm leading-relaxed mb-8 flex-1">
                The Global Reporting Initiative (GRI) provides the world's most widely used standards for sustainability reporting. Best for companies looking to report on a broad range of economic, environmental, and social impacts.
              </p>

              <div className="flex items-center text-sm font-semibold text-slate-400 group-hover:text-blue-600 transition-colors mt-auto">
                Select GRI Framework 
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
          <Card className="h-full bg-white border-slate-200 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-900/5 transition-all overflow-hidden relative rounded-2xl flex flex-col">
            {/* Top Accent Line */}
            <div className="absolute top-0 left-0 w-full h-1.5 bg-indigo-600 group-hover:h-2 transition-all"></div>
            
            <CardContent className="p-8 flex flex-col flex-1">
              <div className="flex justify-between items-start mb-6">
                <div className="w-14 h-14 flex items-center justify-center rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 shadow-sm">
                  <TrendingUp className="h-7 w-7" />
                </div>
                <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wider rounded-full border border-indigo-100">
                  Investor Focused
                </span>
              </div>

              <h3 className="text-2xl font-bold text-slate-900 mb-2">
                SASB Standards
              </h3>
              
              <p className="text-slate-500 text-sm leading-relaxed mb-8 flex-1">
                The Sustainability Accounting Standards Board (SASB) guides the disclosure of financially material sustainability information. Best for communicating ESG risks and opportunities directly to investors.
              </p>

              <div className="flex items-center text-sm font-semibold text-slate-400 group-hover:text-indigo-600 transition-colors mt-auto">
                Select SASB Framework 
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