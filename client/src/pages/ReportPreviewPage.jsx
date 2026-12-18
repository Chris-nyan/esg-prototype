/* eslint-disable no-unused-vars */
import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import axios from "axios";
import { useTranslate } from "@/hooks/useTranslate";

import ReportPDFDocument from "@/components/layout/ReportPDFDocument";
import universalRaw from "@/data/universal.json";
import topicRaw from "@/data/new_topic.json";
import sasbRaw from "@/data/newsasbTopics.json";
import { PDFViewer } from "@react-pdf/renderer";
import { downloadOutput } from '@/lib/credits';
import { formatData } from "@/outputs/disclosures";
import { themeFor, audienceLabel, sortedResponses, flattenSlides } from "@/outputs/reportPptx";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  ArrowLeft, Download, Send, Mail, Loader2, CheckCircle2,
  FileCheck, Presentation, FileText, List
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function ReportPreviewPage() {
  const t = useTranslate();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const { exportFormat = 'both', audience = 'compliance', pptxLayout = 'corporate' } = location.state || {};

  const [report, setReport] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [previewMode, setPreviewMode] = useState(exportFormat === 'pptx' ? 'slides' : 'pdf');

  useEffect(() => {
    axios.get(`${import.meta.env.VITE_API_URL}/api/reports/${id}/full`)
      .then(res => setReport(res.data))
      .catch(err => console.error("Failed to load report:", err));
  }, [id]);

  const theme = useMemo(() => themeFor(pptxLayout), [pptxLayout]);
  const reportTypeLabel = useMemo(() => audienceLabel(audience), [audience]);

  const disclosureMap = useMemo(() => {
    return {
      ...formatData(universalRaw, 'gri'),
      ...formatData(topicRaw, 'gri'),
      ...formatData(sasbRaw, 'sasb')
    };
  }, []);

  const responsesToDisplay = useMemo(() => sortedResponses(report), [report]);

  // One entry per question (= one slide), for the slide preview.
  const flattenedSlides = useMemo(() => flattenSlides(responsesToDisplay, disclosureMap), [responsesToDisplay, disclosureMap]);

  const MyPDFDocument = useMemo(() => {
    if (!report) return null;
    // In-app preview only: watermarked. The downloadable file is built and charged on the server.
    return <ReportPDFDocument report={report} expectedDisclosures={responsesToDisplay} universalRaw={universalRaw} topicRaw={topicRaw} sasbRaw={sasbRaw} watermark="PREVIEW" />;
  }, [report, responsesToDisplay]);

  // Downloads: the server builds the file and charges credits (free for an unchanged re-download).
  const [busy, setBusy] = useState(null);
  const download = async (format) => {
    if (!report) return;
    setBusy(format);
    try {
      await downloadOutput({ refType: 'report', refId: id, format, options: { audience, pptxLayout }, fallbackName: `${report.name || 'Report'}.${format}`, t });
    } finally {
      setBusy(null);
    }
  };

  const handleSendForValidation = async () => {
    if (!email) return alert("Please enter a valid email");
    try {
      setSending(true);
      await axios.post(`${import.meta.env.VITE_API_URL}/api/reports/${id}/send-validation`, { reviewers: [{ email }] });
      setIsSuccess(true);
      setTimeout(() => { setShowModal(false); setIsSuccess(false); setEmail(""); }, 2500);
    } catch (err) { 
      console.error(err);
      alert("Failed to send validation email."); 
    } finally { 
      setSending(false); 
    }
  };

  if (!report) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600 mb-4" />
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">Preparing Preview...</h2>
      </div>
    );
  }

  const SlideWrapper = ({ children, slideNumber }) => (
    <div style={{ backgroundColor: `#${theme.bg}` }} className="aspect-video w-full max-w-5xl mx-auto shadow-2xl relative overflow-hidden flex flex-col shrink-0 mb-10 border border-slate-200 dark:border-slate-800 transition-all hover:scale-[1.01]">
      <div style={{ backgroundColor: `#${theme.accent}` }} className="absolute top-0 left-0 w-full h-2"></div>
      <div className="flex-1 p-12 flex flex-col">{children}</div>
      <div className="absolute bottom-6 left-0 w-full px-12 flex justify-between items-center text-[9px] font-bold uppercase tracking-widest opacity-60" style={{ color: `#${theme.subtext}` }}>
        <span>RecyGlo ESG Intel Platform</span>
        <span className="truncate max-w-[300px] text-center">{report.name}</span>
        <span>Slide {slideNumber}</span>
      </div>
    </div>
  );

  return (
    <div className="h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950 font-sans overflow-hidden text-left transition-colors duration-300">
      
      {/* Sidebar */}
      <div className="w-full md:w-[320px] lg:w-[380px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-10 shadow-sm relative transition-colors duration-300">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 transition-colors">
          <Button variant="ghost" size="sm" className="mb-4 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 -ml-2 transition-colors" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 dark:bg-blue-500 text-white rounded-xl transition-colors"><FileCheck className="h-6 w-6" /></div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight transition-colors">Export Console</h2>
              <span className="text-[10px] font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 transition-colors">Review Professional Output</span>
            </div>
          </div>
        </div>

        <div className="p-6 flex flex-col flex-1 overflow-y-auto">
          <div className="space-y-3 mb-8">
             <Label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase transition-colors">Select Review Mode</Label>
             <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800/50 rounded-xl transition-colors">
                  <button onClick={() => setPreviewMode('pdf')} className={cn("flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all", previewMode === 'pdf' ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}>
                      <FileText className="h-4 w-4" /> PDF
                  </button>
                  <button onClick={() => setPreviewMode('slides')} className={cn("flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all", previewMode === 'slides' ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}>
                      <Presentation className="h-4 w-4" /> PPTX
                  </button>
             </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 mb-8 transition-colors">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm mb-1 transition-colors">{report.name || "Sustainability Report"}</h3>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold px-2 py-1 rounded transition-colors">{reportTypeLabel}</span>
              <span className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold px-2 py-1 rounded transition-colors">Framework: {report.framework || "Standard"}</span>
            </div>
          </div>

          <div className="space-y-4 mt-auto">
            <button type="button" onClick={() => download('pdf')} disabled={busy !== null} className="flex items-center justify-center w-full bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white h-12 rounded-xl text-sm font-bold shadow-lg shadow-slate-900/20 dark:shadow-blue-900/20 transition-all">
              {busy === 'pdf' ? <Loader2 className="animate-spin h-5 w-5" /> : <><Download className="h-4 w-4 mr-2" /> Download PDF</>}
            </button>

            <Button onClick={() => download('pptx')} disabled={busy !== null} variant="outline" className="w-full bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 text-slate-700 dark:text-slate-300 h-12 rounded-xl text-sm font-bold transition-all shadow-sm group">
              {busy === 'pptx' ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Presentation className="h-4 w-4 mr-2 text-slate-400 group-hover:text-blue-600 transition-colors" />} Download PPTX
            </Button>

            <Button onClick={() => setShowModal(true)} className="w-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 h-12 rounded-xl text-sm font-bold mt-4 border border-blue-200 dark:border-blue-800/50 transition-all">
              <Send className="h-4 w-4 mr-2" /> Stakeholder Approval
            </Button>
          </div>
        </div>
      </div>

      {/* Main Preview Area */}
      <div className="flex-1 bg-slate-200 dark:bg-slate-950 p-6 overflow-hidden relative flex flex-col transition-colors duration-300">
        <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-20"></div>
        
        <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 relative z-10 transition-colors">
          {previewMode === 'pdf' ? (
             <PDFViewer width="100%" height="100%" className="border-none">{MyPDFDocument}</PDFViewer>
          ) : (
             <div className="w-full h-full overflow-y-auto bg-slate-100 dark:bg-slate-950 p-12 scrollbar-hide">
                
                {/* 1. Title Page */}
                <SlideWrapper slideNumber={1}>
                  <div className="flex-1 flex flex-col justify-center">
                    <div className="flex gap-10 items-center">
                        <div style={{ backgroundColor: `#${theme.accent}` }} className="w-2.5 h-40 rounded-full"></div>
                        <div>
                            <p style={{ color: `#${theme.accent}` }} className="font-black tracking-[0.4em] text-[10px] mb-6 uppercase">{reportTypeLabel}</p>
                            <h1 style={{ color: `#${theme.title}` }} className="text-6xl font-black uppercase leading-tight">{report?.name}</h1>
                            <p style={{ color: `#${theme.subtext}` }} className="mt-8 font-bold text-xl opacity-70 italic">Reporting Framework: {report?.framework?.toUpperCase()}</p>
                        </div>
                    </div>
                  </div>
                </SlideWrapper>

                {/* 2. Intro Page */}
                {report?.introduction && (
                  <SlideWrapper slideNumber={2}>
                    <h2 style={{ color: `#${theme.title}` }} className="text-4xl font-black mb-8 border-b-2 pb-4 inline-block">Executive Introduction</h2>
                    <div style={{ color: `#${theme.text}` }} className="text-lg leading-relaxed whitespace-pre-wrap opacity-90">
                      {report.introduction}
                    </div>
                  </SlideWrapper>
                )}

                {/* 3. Data Pages (Flattened Questions) */}
                {flattenedSlides.slice(0, 5).map((item, i) => (
                  <SlideWrapper key={i} slideNumber={i + (report?.introduction ? 3 : 2)}>
                    <div className="flex-1 flex flex-col">
                      <h2 style={{ color: `#${theme.accent}` }} className="text-2xl font-black mb-8 tracking-tight truncate">
                         {item.disclosureId}: {item.disclosureTitle}
                      </h2>

                      {/* Professional Table Representation */}
                      <div className="border-2 border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-sm">
                        <div style={{ backgroundColor: `#${theme.accent}` }} className="flex text-white font-black text-[10px] uppercase tracking-widest">
                          <div className="w-[35%] p-4 border-r border-white/20">Reporting Requirement</div>
                          <div className="w-[65%] p-4">Provided Response</div>
                        </div>
                        <div className="flex text-sm bg-white dark:bg-slate-900 flex-1 min-h-[250px]">
                          <div style={{ backgroundColor: `#${theme.boxBg}`, color: `#${theme.title}` }} className="w-[35%] p-6 border-r border-slate-200 dark:border-slate-800">
                              <p className="text-[10px] uppercase font-black opacity-40 mb-3">Req. {item.questionLabel}</p>
                              <p className="font-bold text-base leading-snug">{item.questionTitle}</p>
                              {item.subQuestion && <p className="mt-4 text-[11px] opacity-60 italic leading-relaxed font-medium">Breakdown: {item.subQuestion}</p>}
                          </div>
                          <div style={{ color: `#${theme.text}` }} className="w-[65%] p-8 whitespace-pre-wrap leading-[1.7] text-base font-medium">
                              {item.isOmitted ? <span className="text-red-500 font-bold opacity-80">{item.answer}</span> : item.answer}
                          </div>
                        </div>
                      </div>
                    </div>
                  </SlideWrapper>
                ))}
                
                {flattenedSlides.length > 5 && (
                   <div className="text-center pb-20 text-slate-400 text-[10px] font-black uppercase tracking-[0.5em] animate-pulse">
                     + {flattenedSlides.length - 5} More Data Slides Generated in Full PPTX Export
                   </div>
                )}
             </div>
          )}
        </div>
      </div>

      {/* Approval/Validation Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 border-none rounded-3xl shadow-2xl p-0 overflow-hidden text-left" hideCloseButton>
          <div className="bg-blue-600 p-8 text-white">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black flex items-center gap-3">
                <Send className="h-6 w-6" /> Approval Request
              </DialogTitle>
              <p className="text-blue-100 mt-2 text-sm font-medium">Send this report to a stakeholder for formal validation.</p>
            </DialogHeader>
          </div>
          <div className="p-8 space-y-6 bg-white dark:bg-slate-900">
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Reviewer Email Address</Label>
              <Input type="email" placeholder="compliance@partner.com" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 h-14 rounded-xl px-4" autoFocus />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="ghost" className="rounded-xl font-bold text-slate-500" onClick={() => setShowModal(false)}>Discard</Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 rounded-xl font-bold shadow-lg shadow-blue-600/30 transition-all" onClick={handleSendForValidation} disabled={sending || !email}>
                {sending ? <Loader2 className="animate-spin h-5 w-5" /> : "Send for Review"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}