import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowLeft, ArrowRight, TrendingUp } from "lucide-react";

const SasbIntroductionPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const benefits = [
    "Focuses explicitly on financially material sustainability topics for investors and shareholders.",
    "Provides highly targeted, industry-specific disclosure standards tailored to your sector.",
    "Helps companies communicate ESG risks and growth opportunities clearly and effectively."
  ];

  return (
    <div className="space-y-8 pb-10 max-w-4xl mx-auto pt-4">
      
      {/* Back Button */}
      <Button 
        variant="ghost" 
        size="sm" 
        className="w-fit text-slate-500 hover:text-slate-900 hover:bg-slate-100 -ml-2 rounded-lg transition-colors" 
        onClick={() => navigate(-1)}
      >
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to Frameworks
      </Button>

      {/* Main Card */}
      <Card className="border-slate-200 shadow-xl shadow-slate-200/40 rounded-2xl bg-white overflow-hidden">
        
        {/* Top Gradient Header Area */}
        <div className="bg-gradient-to-b from-indigo-50/80 to-white px-8 pt-12 pb-8 flex flex-col items-center text-center border-b border-slate-100">
          
          <div className="relative mb-6">
            <div className="w-20 h-20 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-600/20 -rotate-3 transition-transform hover:rotate-0 duration-300">
              <TrendingUp className="h-10 w-10" />
            </div>
            <div className="absolute -bottom-3 -right-2 bg-white text-indigo-700 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border border-indigo-100 shadow-sm">
              Standards
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
            Sustainability Accounting Standards Board (SASB)
          </h2>
          <p className="text-slate-500 max-w-xl text-base leading-relaxed">
            The standard for disclosing financially material sustainability information to investors in a cost-effective and decision-useful format.
          </p>
        </div>

        <CardContent className="p-8 sm:p-12">
          
          {/* Benefits List */}
          <div className="space-y-6 max-w-2xl mx-auto mb-10">
            {benefits.map((text, index) => (
              <div key={index} className="flex items-start gap-4 p-4 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                <CheckCircle2 className="text-indigo-600 h-6 w-6 shrink-0 mt-0.5" />
                <p className="text-slate-700 font-medium leading-relaxed">
                  {text}
                </p>
              </div>
            ))}
          </div>

          {/* CTA Button */}
          <div className="flex justify-center pt-6 border-t border-slate-100">
            <Button
              onClick={() => navigate(`/app/report/${id}/sasb/setup`)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 h-12 rounded-xl text-base font-semibold shadow-md shadow-indigo-600/20 transition-all group"
            >
              Begin SASB Setup
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>

        </CardContent>
      </Card>
    </div>
  );
};

export default SasbIntroductionPage;