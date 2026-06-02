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
  Building, Globe, Palette, Languages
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
  const [audience, setAudience] = useState("compliance");
  const [exportFormat, setExportFormat] = useState("both");
  const [pptxLayout, setPptxLayout] = useState("corporate");
  
  // 🔥 NEW: Language State
  const [language, setLanguage] = useState("en"); // en, th, vi, my

  const handleOpenExportModal = () => {
    setIsExportModalOpen(true);
  };

  const handleNext = async () => {
    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');
      
      await fetch(`${import.meta.env.VITE_API_URL}/api/reports/${id}/content`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          introductionEnabled: enableIntro,
          introduction: introText,
          language: language // 👈 Pass the selected language to the backend
        }),
      });

      // Pass ALL preferences (including language) to the Preview Page
      navigate(`/app/report/${id}/preview`, { 
        state: { audience, exportFormat, pptxLayout, language } 
      });
    } catch (err) {
      console.error(err);
      alert(t('report_content.alerts.save_failed') || "Failed to save preferences.");
    } finally {
      setIsSaving(false);
      setIsExportModalOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans pb-24 selection:bg-blue-100 selection:text-blue-900 transition-colors duration-300">
      <ReportWorkflowHeader currentStep={1} />

      <main className="max-w-4xl mx-auto px-6 py-12 text-left">
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-bold uppercase tracking-widest border border-blue-200 dark:border-blue-800/50 transition-colors">
            <LayoutTemplate className="h-3.5 w-3.5" /> {t('report_content.badge') || "Report Intro"}
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight transition-colors">
            {t('report_content.title') || "Executive Summary"}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-lg max-w-2xl transition-colors">
            {t('report_content.subtitle') || "Draft a compelling introduction for your stakeholders before generating the final document."}
          </p>
        </div>

        <Card className="rounded-3xl shadow-xl shadow-slate-200/40 dark:shadow-none border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 transition-colors">
          <CardContent className="p-0">
            <div className="p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 transition-colors">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-xl shrink-0 transition-colors">
                  <AlignLeft className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">{t('report_content.executive_intro.title') || "Include Introduction"}</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed max-w-md transition-colors">
                    {t('report_content.executive_intro.description') || "Add a custom executive summary to the beginning of your report."}
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input type="checkbox" checked={enableIntro} onChange={() => setEnableIntro(!enableIntro)} className="sr-only peer" />
                <div className="w-14 h-8 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-100 dark:peer-focus:ring-blue-900/50 rounded-full peer peer-checked:after:translate-x-6 peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-600 dark:peer-checked:bg-blue-500 shadow-inner transition-colors"></div>
                <span className="ml-3 text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-8 transition-colors">
                  {enableIntro ? (t('report_content.executive_intro.toggle_on') || "ON") : (t('report_content.executive_intro.toggle_off') || "OFF")}
                </span>
              </label>
            </div>

            <div className={cn("transition-all duration-500 overflow-hidden", enableIntro ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0")}>
              <div className="p-8 sm:p-10">
                <div className="flex items-center gap-2 mb-4">
                  <Type className="h-4 w-4 text-slate-400 dark:text-slate-500 transition-colors" />
                  <label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider transition-colors">
                    {t('report_content.editor.label') || "Draft Content"}
                  </label>
                </div>
                
                <div className="relative group">
                  <Textarea
                    value={introText}
                    onChange={(e) => setIntroText(e.target.value)}
                    placeholder={t('report_content.editor.placeholder') || "Write your executive summary here..."}
                    className="w-full bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-slate-800 focus-visible:bg-white dark:focus-visible:bg-slate-900 rounded-2xl p-6 min-h-[250px] text-base text-slate-700 dark:text-slate-200 leading-relaxed resize-y focus-visible:ring-0 focus-visible:border-blue-400 dark:focus-visible:border-blue-500 shadow-inner transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600"
                  />
                  <div className="absolute bottom-4 right-6 opacity-0 group-focus-within:opacity-100 transition-opacity">
                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                      {introText.trim().length > 0 ? `${introText.trim().split(/\s+/).length} words` : "Drafting..."}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <div className="fixed bottom-0 left-0 md:left-[280px] right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-6 sm:px-10 py-4 flex justify-between items-center z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] transition-colors duration-300">
        <Button variant="ghost" onClick={() => navigate(-1)} className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl px-4 font-semibold transition-colors">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>

        <Button onClick={handleOpenExportModal} disabled={enableIntro && !introText.trim()} className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white px-6 sm:px-8 h-12 rounded-xl text-sm sm:text-base font-bold shadow-lg shadow-blue-600/20 transition-all group disabled:opacity-70 disabled:cursor-not-allowed">
          Generate Report <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
        </Button>
      </div>

      <Dialog open={isExportModalOpen} onOpenChange={setIsExportModalOpen}>
        <DialogContent className="sm:max-w-[650px] bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-2xl transition-colors duration-300 max-h-[90vh] overflow-y-auto scrollbar-thin">
          <DialogHeader className="mb-6 text-left shrink-0">
            <DialogTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100 transition-colors">Export Preferences</DialogTitle>
            <DialogDescription className="text-slate-500 dark:text-slate-400 mt-2 transition-colors">Tailor the final output format, language, and narrative tone before generating the report.</DialogDescription>
          </DialogHeader>

          <div className="space-y-8">
            
            {/* 🔥 NEW: Report Language Selection */}
            {/* 🔥 UPDATED: Report Language Selection */}
            <div>
              <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 block text-left flex items-center gap-2 transition-colors">
                <Languages className="h-4 w-4" /> 1. Report Language
              </label>
              {/* Changed grid-cols-4 to grid-cols-3 or 6 to fit them better, using grid-cols-3 sm:grid-cols-6 */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { id: 'en', label: 'English', icon: '🇬🇧' },
                  { id: 'th', label: 'Thai', icon: '🇹🇭' },
                  { id: 'vi', label: 'Vietnamese', icon: '🇻🇳' },
                  { id: 'my', label: 'Myanmar', icon: '🇲🇲' },
                  { id: 'ms', label: 'Malay', icon: '🇲🇾' },    // <-- ADDED MALAY
                  { id: 'ko', label: 'Korean', icon: '🇰🇷' }     // <-- ADDED KOREAN
                ].map((lang) => (
                  <div key={lang.id} onClick={() => setLanguage(lang.id)} className={cn("cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all", language === lang.id ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-900/20 shadow-sm" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                    <span className="text-2xl mb-1">{lang.icon}</span>
                    <span className={cn("text-xs font-bold transition-colors", language === lang.id ? "text-blue-900 dark:text-blue-100" : "text-slate-600 dark:text-slate-400")}>{lang.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Target Audience */}
            <div>
              <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 block text-left transition-colors">2. Target Audience</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div onClick={() => setAudience('internal')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", audience === 'internal' ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-900/20" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                  <Building className={cn("h-6 w-6 mb-2 transition-colors", audience === 'internal' ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500")} />
                  <span className={cn("text-sm font-bold transition-colors", audience === 'internal' ? "text-blue-900 dark:text-blue-100" : "text-slate-600 dark:text-slate-400")}>Internal</span>
                </div>
                <div onClick={() => setAudience('compliance')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", audience === 'compliance' ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-900/20" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                  <ShieldCheck className={cn("h-6 w-6 mb-2 transition-colors", audience === 'compliance' ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500")} />
                  <span className={cn("text-sm font-bold transition-colors", audience === 'compliance' ? "text-blue-900 dark:text-blue-100" : "text-slate-600 dark:text-slate-400")}>Compliance</span>
                </div>
                <div onClick={() => setAudience('external')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", audience === 'external' ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-900/20" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                  <Globe className={cn("h-6 w-6 mb-2 transition-colors", audience === 'external' ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500")} />
                  <span className={cn("text-sm font-bold transition-colors", audience === 'external' ? "text-blue-900 dark:text-blue-100" : "text-slate-600 dark:text-slate-400")}>External</span>
                </div>
              </div>
            </div>

            {/* Output Format */}
            <div>
              <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 block text-left transition-colors">3. Output Format</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div onClick={() => setExportFormat('pdf')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", exportFormat === 'pdf' ? "border-rose-500 dark:border-rose-500 bg-rose-50/50 dark:bg-rose-900/20" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                  <FileText className={cn("h-6 w-6 mb-2 transition-colors", exportFormat === 'pdf' ? "text-rose-600 dark:text-rose-400" : "text-slate-400 dark:text-slate-500")} />
                  <span className={cn("text-sm font-bold transition-colors", exportFormat === 'pdf' ? "text-rose-900 dark:text-rose-100" : "text-slate-600 dark:text-slate-400")}>PDF Only</span>
                </div>
                <div onClick={() => setExportFormat('pptx')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", exportFormat === 'pptx' ? "border-amber-500 dark:border-amber-500 bg-amber-50/50 dark:bg-amber-900/20" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                  <Presentation className={cn("h-6 w-6 mb-2 transition-colors", exportFormat === 'pptx' ? "text-amber-600 dark:text-amber-400" : "text-slate-400 dark:text-slate-500")} />
                  <span className={cn("text-sm font-bold transition-colors", exportFormat === 'pptx' ? "text-amber-900 dark:text-amber-100" : "text-slate-600 dark:text-slate-400")}>PowerPoint</span>
                </div>
                <div onClick={() => setExportFormat('both')} className={cn("cursor-pointer border-2 rounded-xl p-4 flex flex-col items-center text-center transition-all", exportFormat === 'both' ? "border-emerald-500 dark:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-900/20" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                  <div className="flex -space-x-2 mb-2">
                    <FileText className={cn("h-6 w-6 transition-colors", exportFormat === 'both' ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500")} />
                    <Presentation className={cn("h-6 w-6 transition-colors", exportFormat === 'both' ? "text-emerald-500 dark:text-emerald-300" : "text-slate-300 dark:text-slate-600")} />
                  </div>
                  <span className={cn("text-sm font-bold transition-colors", exportFormat === 'both' ? "text-emerald-900 dark:text-emerald-100" : "text-slate-600 dark:text-slate-400")}>Both</span>
                </div>
              </div>
            </div>

            {/* PowerPoint Layout */}
            {(exportFormat === 'pptx' || exportFormat === 'both') && (
              <div className="animate-in slide-in-from-top-2 fade-in duration-300">
                <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 block text-left flex items-center gap-2 transition-colors">
                  <Palette className="h-4 w-4" /> 4. Presentation Theme
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div onClick={() => setPptxLayout('corporate')} className={cn("cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all", pptxLayout === 'corporate' ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-900/20" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                    <div className="w-full h-8 bg-blue-900 dark:bg-blue-800 rounded-md mb-2 border border-blue-800 dark:border-blue-700 transition-colors"></div>
                    <span className={cn("text-sm font-bold transition-colors", pptxLayout === 'corporate' ? "text-blue-900 dark:text-blue-100" : "text-slate-600 dark:text-slate-400")}>Corporate</span>
                  </div>
                  <div onClick={() => setPptxLayout('modern')} className={cn("cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all", pptxLayout === 'modern' ? "border-emerald-600 dark:border-emerald-500 bg-emerald-50/50 dark:bg-emerald-900/20" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                    <div className="w-full h-8 bg-emerald-600 dark:bg-emerald-500 rounded-md mb-2 border border-emerald-500 dark:border-emerald-400 transition-colors"></div>
                    <span className={cn("text-sm font-bold transition-colors", pptxLayout === 'modern' ? "text-emerald-900 dark:text-emerald-100" : "text-slate-600 dark:text-slate-400")}>Modern</span>
                  </div>
                  <div onClick={() => setPptxLayout('minimalist')} className={cn("cursor-pointer border-2 rounded-xl p-3 flex flex-col items-center text-center transition-all", pptxLayout === 'minimalist' ? "border-slate-600 dark:border-slate-500 bg-slate-50/50 dark:bg-slate-800/50" : "border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700")}>
                    <div className="w-full h-8 bg-white dark:bg-slate-900 rounded-md mb-2 border-2 border-slate-200 dark:border-slate-700 transition-colors"></div>
                    <span className={cn("text-sm font-bold transition-colors", pptxLayout === 'minimalist' ? "text-slate-900 dark:text-slate-100" : "text-slate-600 dark:text-slate-400")}>Minimalist</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 shrink-0">
            <Button variant="ghost" onClick={() => setIsExportModalOpen(false)} className="rounded-xl h-12 px-6 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">Cancel</Button>
            <Button onClick={handleNext} disabled={isSaving} className="bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white rounded-xl h-12 px-8 font-bold shadow-lg transition-colors">
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : "Confirm & Generate"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReportContentPage;