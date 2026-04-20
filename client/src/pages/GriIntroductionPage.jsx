import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowLeft, ArrowRight, Globe2 } from "lucide-react";

const GriIntroductionPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const benefits = [
    "Helps you communicate your impacts on key sustainability issues with a broad range of stakeholders.",
    "Applicable across all industries, countries, company sizes, public and private firms.",
    "The first and most widely adopted standards for sustainability reporting globally."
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
        <div className="bg-gradient-to-b from-blue-50/80 to-white px-8 pt-12 pb-8 flex flex-col items-center text-center border-b border-slate-100">
          
          <div className="relative mb-6">
            <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20 rotate-3 transition-transform hover:rotate-0 duration-300">
              <Globe2 className="h-10 w-10" />
            </div>
            <div className="absolute -bottom-3 -right-4 bg-white text-blue-700 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border border-blue-100 shadow-sm">
              2021 Update
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
            Global Reporting Initiative (GRI)
          </h2>
          <p className="text-slate-500 max-w-xl text-base leading-relaxed">
            The foundation for comprehensive sustainability reporting, designed to help organizations take responsibility for their impacts.
          </p>
        </div>

        <CardContent className="p-8 sm:p-12">
          
          {/* Benefits List */}
          <div className="space-y-6 max-w-2xl mx-auto mb-10">
            {benefits.map((text, index) => (
              <div key={index} className="flex items-start gap-4 p-4 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                <CheckCircle2 className="text-blue-600 h-6 w-6 shrink-0 mt-0.5" />
                <p className="text-slate-700 font-medium leading-relaxed">
                  {text}
                </p>
              </div>
            ))}
          </div>

          {/* CTA Button */}
          <div className="flex justify-center pt-6 border-t border-slate-100">
            <Button
              onClick={() => navigate(`/app/report/${id}/gri/setup`)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 rounded-xl text-base font-semibold shadow-md shadow-blue-600/20 transition-all group"
            >
              Begin GRI Setup
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>

        </CardContent>
      </Card>
    </div>
  );
};

export default GriIntroductionPage;