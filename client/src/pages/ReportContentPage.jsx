/* eslint-disable no-unused-vars */
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslate } from "@/hooks/useTranslate";
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { 
  AlignLeft, LayoutTemplate, ArrowRight, ArrowLeft,
  Loader2, Type, Users, FileText, Presentation, ShieldCheck,
  Building, Globe, Palette
} from "lucide-react";
import { cn } from "@/lib/utils";

const ReportContentPage = () => {
  const t = useTranslate();
  const { id } = useParams();
  const navigate = useNavigate();

  const [enableIntro, setEnableIntro] = useState(true);
  const [introText, setIntroText] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // --- Export Preferences State ---
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [audience, setAudience] = useState("compliance"); // internal, external, compliance
  const [exportFormat, setExportFormat] = useState("both"); // pdf, pptx, both
  
  // 🔥 NEW: Presentation Layout State
  const [pptxLayout, setPptxLayout] = useState("corporate"); // corporate, modern, minimalist

  const handleOpenExportModal = () => {
    setIsExportModalOpen(true);
  };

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

      // Pass ALL preferences to the Preview Page
      navigate(`/app/report/${id}/preview`, { 
        state: { audience, exportFormat, pptxLayout } 
      });
    } catch (err) {
      console.error(err);
      alert(t('report_content.alerts.save_failed'));
    } finally {
      setIsSaving(false);
      setIsExportModalOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-24 selection:bg-blue-100 selection:text-blue-900">
      <ReportWorkflowHeader currentStep={1} />

      <main className="max-w-4xl mx-auto px-6 py-12 text-left">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-widest border border-blue-200">
            <LayoutTemplate className="h-3.5 w-3.5" /> {t('report_content.badge') || "Report Intro"}
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('report_content.title') || "Executive Summary"}
          </h1>
          <p className="text-slate-500 mt-2 text-lg max-w-2xl">
            {t('report_content.subtitle') || "Draft a compelling introduction for your stakeholders before generating the final document."}
          </p>
        </div>

        <Card className="rounded-3xl shadow-xl shadow-slate-200/40 border border-slate-200 overflow-hidden bg-white">
          <CardContent className="p-0">
            <div className="p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-100 text-blue-700 rounded-xl shrink-0">
                  <AlignLeft className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">{t('report_content.executive_intro.title') || "Include Introduction"}</h2>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed max-w-md">
                    {t('report_content.executive_intro.description') || "Add a custom executive summary to the beginning of your report."}
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input type="checkbox" checked={enableIntro} onChange={() => setEnableIntro(!enableIntro)} className="sr-only peer" />
                <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-6 peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-600 shadow-inner"></div>
                <span className="ml-3 text-sm font-bold text-slate-700 uppercase tracking-wider w-8">
                  {enableIntro ? (t('report_content.executive_intro.toggle_on') || "ON") : (t('report_content.executive_intro.toggle_off') || "OFF")}
                </span>
              </label>
            </div>

            <div className={cn("transition-all duration-500 overflow-hidden", enableIntro ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0")}>
              <div className="p-8 sm:p-10">
                <div className="flex items-center gap-2 mb-4">
                  <Type className="h-4 w-4 text-slate-400" />
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                    {t('report_content.editor.label') || "Draft Content"}
                  </label>
                </div>
                
                <div className="relative group">
                  <Textarea
                    value={introText}
                    onChange={(e) => setIntroText(e.target.value)}
                    placeholder={t('report_content.editor.placeholder') || "Write your executive summary here..."}
                    className="w-full bg-slate-50 border-2 border-slate-100 focus-visible:bg-white rounded-2xl p-6 min-h-[250px] text-base text-slate-700 leading-relaxed resize-y focus-visible:ring-0 focus-visible:border-blue-400 shadow-inner transition-all placeholder:text-slate-400"
                  />
                  <div className="absolute bottom-4 right-6 opacity-0 group-focus-within:opacity-100 transition-opacity">
                    <span className="text-xs font-medium text-slate-400">
                      {introText.trim().length > 0 ? `${introText.trim().split(/\s+/).length} words` : "Drafting..."}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <div className="fixed bottom-0 left-0 md:left-[280px] right-0 bg-white/90 backdrop-blur-md border-t border-slate-200 px-6 sm:px-10 py-4 flex justify-between items-center z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <Button variant="ghost" onClick={() => navigate(-1)} className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl px-4 font-semibold transition-colors">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>

        <Button onClick={handleOpenExportModal} disabled={enableIntro && !introText.trim()} className="bg-blue-600 hover:bg-blue-700 text-white px-6 sm:px-8 h-12 rounded-xl text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 transition-all group disabled:opacity-70 disabled:cursor-not-allowed">
          Generate Report <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
        </Button>
      </div>

      <Dialog open={isExportModalOpen} onOpenChange={setIsExportModalOpen}>
        <DialogContent className="sm:max-w-[600px] bg-white rounded-3xl p-8 border-none shadow-2xl">
          <DialogHeader className="mb-6 text-left">
            <DialogTitle className="text-2xl font-bold text-slate-900">Export Preferences</DialogTitle>
            <DialogDescription className="text-slate-500 mt-2">Tailor the final output format and narrative tone before generating the report.</DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Target Audience */}
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 block text-left">1. Target Audience</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div onClick={() => setAudience('internal')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", audience === 'internal' ? "border-blue-600 bg-blue-50/50" : "border-slate-100 hover:border-slate-300")}>
                  <Building className={cn("h-6 w-6 mb-2", audience === 'internal' ? "text-blue-600" : "text-slate-400")} />
                  <span className={cn("text-sm font-bold", audience === 'internal' ? "text-blue-900" : "text-slate-600")}>Internal</span>
                </div>
                <div onClick={() => setAudience('compliance')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", audience === 'compliance' ? "border-blue-600 bg-blue-50/50" : "border-slate-100 hover:border-slate-300")}>
                  <ShieldCheck className={cn("h-6 w-6 mb-2", audience === 'compliance' ? "text-blue-600" : "text-slate-400")} />
                  <span className={cn("text-sm font-bold", audience === 'compliance' ? "text-blue-900" : "text-slate-600")}>Compliance</span>
                </div>
                <div onClick={() => setAudience('external')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", audience === 'external' ? "border-blue-600 bg-blue-50/50" : "border-slate-100 hover:border-slate-300")}>
                  <Globe className={cn("h-6 w-6 mb-2", audience === 'external' ? "text-blue-600" : "text-slate-400")} />
                  <span className={cn("text-sm font-bold", audience === 'external' ? "text-blue-900" : "text-slate-600")}>External</span>
                </div>
              </div>
            </div>

            {/* Output Format */}
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 block text-left">2. Output Format</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div onClick={() => setExportFormat('pdf')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", exportFormat === 'pdf' ? "border-rose-500 bg-rose-50/50" : "border-slate-100 hover:border-slate-300")}>
                  <FileText className={cn("h-6 w-6 mb-2", exportFormat === 'pdf' ? "text-rose-600" : "text-slate-400")} />
                  <span className={cn("text-sm font-bold", exportFormat === 'pdf' ? "text-rose-900" : "text-slate-600")}>PDF Only</span>
                </div>
                <div onClick={() => setExportFormat('pptx')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", exportFormat === 'pptx' ? "border-amber-500 bg-amber-50/50" : "border-slate-100 hover:border-slate-300")}>
                  <Presentation className={cn("h-6 w-6 mb-2", exportFormat === 'pptx' ? "text-amber-600" : "text-slate-400")} />
                  <span className={cn("text-sm font-bold", exportFormat === 'pptx' ? "text-amber-900" : "text-slate-600")}>PowerPoint</span>
                </div>
                <div onClick={() => setExportFormat('both')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", exportFormat === 'both' ? "border-emerald-500 bg-emerald-50/50" : "border-slate-100 hover:border-slate-300")}>
                  <div className="flex -space-x-2 mb-2">
                    <FileText className={cn("h-6 w-6", exportFormat === 'both' ? "text-emerald-600" : "text-slate-400")} />
                    <Presentation className={cn("h-6 w-6", exportFormat === 'both' ? "text-emerald-500" : "text-slate-300")} />
                  </div>
                  <span className={cn("text-sm font-bold", exportFormat === 'both' ? "text-emerald-900" : "text-slate-600")}>Both</span>
                </div>
              </div>
            </div>

            {/* 🔥 NEW: PowerPoint Layout (Only shows if PPTX or Both is selected) */}
            {(exportFormat === 'pptx' || exportFormat === 'both') && (
              <div className="animate-in slide-in-from-top-2 fade-in duration-300">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 block text-left flex items-center gap-2">
                  <Palette className="h-4 w-4" /> 3. Presentation Theme
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div onClick={() => setPptxLayout('corporate')} className={cn("cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all", pptxLayout === 'corporate' ? "border-blue-600 bg-blue-50/50" : "border-slate-100 hover:border-slate-300")}>
                    <div className="w-full h-8 bg-blue-900 rounded-md mb-2 border border-blue-800"></div>
                    <span className={cn("text-sm font-bold", pptxLayout === 'corporate' ? "text-blue-900" : "text-slate-600")}>Corporate</span>
                  </div>
                  <div onClick={() => setPptxLayout('modern')} className={cn("cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all", pptxLayout === 'modern' ? "border-emerald-600 bg-emerald-50/50" : "border-slate-100 hover:border-slate-300")}>
                    <div className="w-full h-8 bg-emerald-600 rounded-md mb-2 border border-emerald-500"></div>
                    <span className={cn("text-sm font-bold", pptxLayout === 'modern' ? "text-emerald-900" : "text-slate-600")}>Modern</span>
                  </div>
                  <div onClick={() => setPptxLayout('minimalist')} className={cn("cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all", pptxLayout === 'minimalist' ? "border-slate-600 bg-slate-50/50" : "border-slate-100 hover:border-slate-300")}>
                    <div className="w-full h-8 bg-white rounded-md mb-2 border-2 border-slate-200"></div>
                    <span className={cn("text-sm font-bold", pptxLayout === 'minimalist' ? "text-slate-900" : "text-slate-600")}>Minimalist</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 mt-8">
            <Button variant="ghost" onClick={() => setIsExportModalOpen(false)} className="rounded-xl h-12 px-6">Cancel</Button>
            <Button onClick={handleNext} disabled={isSaving} className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl h-12 px-8 font-bold shadow-lg">
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : "Confirm & Generate"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReportContentPage;