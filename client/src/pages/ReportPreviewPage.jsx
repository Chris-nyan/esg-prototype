/* eslint-disable no-unused-vars */
import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import axios from "axios";
import { useTranslate } from "@/hooks/useTranslate";

import ReportPDFDocument from "@/components/layout/ReportPDFDocument";
import universalRaw from "@/data/universal.json";
import topicRaw from "@/data/new_topic.json";
import sasbRaw from "@/data/newsasbTopics.json";
import { PDFViewer, PDFDownloadLink } from "@react-pdf/renderer";
import { formatData } from "@/pages/DataEntryPage"; 

import pptxgen from "pptxgenjs";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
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

  const theme = useMemo(() => {
    const themes = {
      corporate: { bg: "F8FAFC", title: "1E3A8A", text: "1E293B", accent: "2563EB", subtext: "64748B" },
      modern: { bg: "FFFFFF", title: "065F46", text: "1F2937", accent: "10B981", subtext: "059669" },
      minimalist: { bg: "FFFFFF", title: "111827", text: "3F3F46", accent: "D1D5DB", subtext: "9CA3AF" }
    };
    return themes[pptxLayout] || themes.corporate;
  }, [pptxLayout]);

  const reportTypeLabel = useMemo(() => {
    const labels = {
      internal: "Internal Stakeholder Report",
      compliance: "Compliance Report",
      external: "External ESG Disclosure"
    };
    return labels[audience] || "Sustainability Report";
  }, [audience]);

  const disclosureMap = useMemo(() => {
    return {
      ...formatData(universalRaw, 'gri'),
      ...formatData(topicRaw, 'gri'),
      ...formatData(sasbRaw, 'sasb')
    };
  }, []);

  const responsesToDisplay = useMemo(() => {
    if (!report?.responses) return [];
    return [...report.responses].sort((a, b) => a.disclosureId.localeCompare(b.disclosureId));
  }, [report]);

  const MyPDFDocument = useMemo(() => {
    if (!report) return null;
    return <ReportPDFDocument report={report} expectedDisclosures={responsesToDisplay} universalRaw={universalRaw} topicRaw={topicRaw} sasbRaw={sasbRaw} />;
  }, [report, responsesToDisplay]);

  // 🔥 ADVANCED PPTX GENERATOR WITH MULTI-QUESTION SUPPORT & AUTO-PAGING
  const handleDownloadPPTX = () => {
    if (!report) return;
    let pres = new pptxgen();
    pres.layout = "LAYOUT_16x9";

    pres.defineSlideMaster({
      title: "RECYGLO_MASTER",
      background: { color: theme.bg },
      objects: [
        { rect: { x: 0, y: 0, w: "100%", h: 0.1, fill: { color: theme.accent } } },
        { text: { text: "© RecyGlo ESG Intel Platform", options: { x: 0.5, y: "94%", fontSize: 9, color: theme.subtext } } },
        { text: { text: report.name, options: { x: 4, y: "94%", w: 4, align: "center", fontSize: 9, color: theme.subtext } } },
        { text: { text: "Slide ", options: { x: "92%", y: "94%", fontSize: 9, color: theme.subtext } } }
      ]
    });

    let titleSlide = pres.addSlide({ masterName: "RECYGLO_MASTER" });
    titleSlide.addShape(pres.ShapeType.rect, { x: 0.5, y: 2.2, w: 0.1, h: 1.5, fill: { color: theme.accent } });
    titleSlide.addText(reportTypeLabel.toUpperCase(), { x: 0.8, y: 2.4, fontSize: 14, color: theme.accent, bold: true, charSpacing: 3 });
    titleSlide.addText(report.name, { x: 0.8, y: 2.8, w: 8, fontSize: 44, bold: true, color: theme.title });
    titleSlide.addText(`Framework: ${report.framework?.toUpperCase() || "Standard"}`, { x: 0.8, y: 3.9, fontSize: 14, color: theme.subtext });

    if (responsesToDisplay.length > 0) {
      let tocSlide = pres.addSlide({ masterName: "RECYGLO_MASTER" });
      tocSlide.addText("Report Contents", { x: 0.5, y: 0.6, fontSize: 32, bold: true, color: theme.title });
      let tocLines = responsesToDisplay.map(r => ({ 
        text: `${r.disclosureId}: ${disclosureMap[r.disclosureId]?.title || 'Standard Requirement'}`, 
        options: { bullet: true, margin: 5, color: theme.text, fontSize: 14 } 
      }));
      tocSlide.addText(tocLines, { x: 0.5, y: 1.4, w: 9, h: 5.5, valign: 'top', lineSpacing: 22, autoPaged: true });
    }

    if (report.introduction) {
      let introSlide = pres.addSlide({ masterName: "RECYGLO_MASTER" });
      introSlide.addText("Executive Introduction", { x: 0.5, y: 0.6, fontSize: 32, bold: true, color: theme.title });
      introSlide.addText(report.introduction, { x: 0.5, y: 1.4, w: 9, h: 5.5, fontSize: 16, color: theme.text, valign: "top", autoPaged: true, lineSpacing: 24, breakLine: true });
    }

    responsesToDisplay.forEach((resp) => {
      const disclosure = disclosureMap[resp.disclosureId] || { title: "Standard Requirement", questions: [] };
      const answers = resp.answer?.split("\n\n") || [];

      let s = pres.addSlide({ masterName: "RECYGLO_MASTER" });
      
      let textItems = [];
      textItems.push({ 
          text: `${resp.disclosureId}: ${disclosure.title}\n\n`, 
          options: { fontSize: 24, bold: true, color: theme.accent, breakLine: true } 
      });

      disclosure.questions.forEach((q, idx) => {
          textItems.push({ 
              text: `Requirement ${q.label}: ${q.title}\n`, 
              options: { bold: true, color: theme.title, fontSize: 16, breakLine: true } 
          });
          
          if (q.subQuestion) {
              textItems.push({ 
                  text: `Breakdown: ${q.subQuestion.replace(/\\n/g, ', ')}\n`, 
                  options: { italic: true, color: theme.subtext, fontSize: 14, breakLine: true } 
              });
          }

          const ansVal = answers[idx]?.trim();
          const ansText = resp.isOmitted 
            ? `[REQUIREMENT OMITTED] Reason: ${resp.omissionReason}\n\n`
            : `${ansVal ? ansVal : "No response provided."}\n\n`;

          textItems.push({ text: ansText, options: { color: theme.text, fontSize: 14, breakLine: true } });
      });

      // 🔥 FIX: Expand boundaries to allow PPTXGenJS auto-pager to trigger correctly without shrink-to-fit issues
      s.addText(textItems, { 
          x: 0.5, y: 0.5, w: 9.0, h: 6.0, 
          valign: "top", autoPaged: true, lineSpacing: 24, margin: 10, wrap: true 
      });
    });

    pres.writeFile({ fileName: `${report.name || 'Sustainability_Report'}_Presentation.pptx` });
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
        <div className="relative flex items-center justify-center mb-4">
          <div className="absolute inset-0 rounded-full blur-xl bg-blue-200 dark:bg-blue-900/50 animate-pulse transition-colors"></div>
          <div className="relative bg-white dark:bg-slate-800 p-4 rounded-full shadow-md border border-blue-100 dark:border-slate-700 text-blue-600 dark:text-blue-400 transition-colors">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">Generating Document...</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm transition-colors">Building layout based on your preferences</p>
      </div>
    );
  }

  const showPDF = exportFormat === 'pdf' || exportFormat === 'both';
  const showPPTX = exportFormat === 'pptx' || exportFormat === 'both';

  const SlideWrapper = ({ children, slideNumber }) => (
    <div style={{ backgroundColor: `#${theme.bg}` }} className="aspect-video w-full max-w-5xl mx-auto shadow-2xl relative overflow-hidden flex flex-col shrink-0 mb-10 border border-slate-200/50 dark:border-slate-700/50">
      <div style={{ backgroundColor: `#${theme.accent}` }} className="absolute top-0 left-0 w-full h-3"></div>
      <div className="flex-1 p-12 sm:p-16 flex flex-col">{children}</div>
      <div className="absolute bottom-6 left-0 w-full px-12 flex justify-between items-center text-[10px] font-bold" style={{ color: `#${theme.subtext}` }}>
        <span>© RecyGlo ESG Intel Platform</span>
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
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight transition-colors">Final Export</h2>
              <span className="text-[10px] font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 transition-colors">Review Output</span>
            </div>
          </div>
        </div>

        <div className="p-6 flex flex-col flex-1 overflow-y-auto">
          {(showPDF && showPPTX) && (
            <div className="space-y-3 mb-8">
               <Label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase transition-colors">Select Review Mode</Label>
               <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800/50 rounded-xl transition-colors">
                    <button onClick={() => setPreviewMode('pdf')} className={cn("flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all", previewMode === 'pdf' ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}>
                        <FileText className="h-4 w-4" /> PDF Report
                    </button>
                    <button onClick={() => setPreviewMode('slides')} className={cn("flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all", previewMode === 'slides' ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}>
                        <Presentation className="h-4 w-4" /> Slides
                    </button>
               </div>
            </div>
          )}

          <div className="bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 mb-8 transition-colors">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm mb-1 transition-colors">{report.name || "Sustainability Report"}</h3>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold px-2 py-1 rounded transition-colors">{reportTypeLabel}</span>
              <span className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold px-2 py-1 rounded transition-colors">Framework: {report.framework || "Standard"}</span>
              {showPPTX && <span className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold px-2 py-1 rounded transition-colors">Theme: {pptxLayout}</span>}
            </div>
          </div>

          <div className="space-y-4 mt-auto">
            {showPDF && (
              <PDFDownloadLink document={MyPDFDocument} fileName={`${report?.name || 'Report'}.pdf`} className="flex items-center justify-center w-full bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white h-12 rounded-xl text-sm font-bold shadow-lg shadow-slate-900/20 dark:shadow-blue-900/20 transition-all">
                {({ loading }) => loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin text-slate-400 dark:text-blue-200" /> Preparing PDF...</> : <><Download className="h-4 w-4 mr-2" /> Download Report</>}
              </PDFDownloadLink>
            )}

            {showPPTX && (
              <Button onClick={handleDownloadPPTX} variant="outline" className="w-full bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 h-12 rounded-xl text-sm font-bold transition-all shadow-sm group">
                <Presentation className="h-4 w-4 mr-2 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" /> Download PPTX
              </Button>
            )}

            <Button onClick={() => setShowModal(true)} className="w-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 h-12 rounded-xl text-sm font-bold mt-4 border border-blue-200 dark:border-blue-800/50 transition-all">
              <Send className="h-4 w-4 mr-2" /> Send for Validation
            </Button>
          </div>
        </div>
      </div>

      {/* Main Preview Area */}
      <div className="flex-1 bg-slate-200 dark:bg-slate-950 p-4 sm:p-6 overflow-hidden relative flex flex-col transition-colors duration-300">
        <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-40 transition-colors"></div>
        
        <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl border border-slate-300 dark:border-slate-800 bg-[#E2E8F0] dark:bg-slate-900 relative z-10 transition-colors">
          {previewMode === 'pdf' ? (
             <PDFViewer width="100%" height="100%" className="border-none bg-white">{MyPDFDocument}</PDFViewer>
          ) : (
             <div className="w-full h-full overflow-y-auto bg-slate-800 dark:bg-slate-950 p-8 sm:p-12 scrollbar-hide transition-colors">
                
                {/* Note: Slide wrappers intentionally keep their theme-provided inline styles to act as accurate WYSIWYG previews for the exported PPTX. */}
                <SlideWrapper slideNumber={1}>
                  <div className="flex-1 flex flex-col justify-center">
                    <div className="flex gap-8 items-center z-10">
                        <div style={{ backgroundColor: `#${theme.accent}` }} className="w-2 h-32"></div>
                        <div>
                            <p style={{ color: `#${theme.accent}` }} className="font-bold tracking-[0.2em] text-sm mb-4">{reportTypeLabel.toUpperCase()}</p>
                            <h1 style={{ color: `#${theme.title}` }} className="text-5xl font-black uppercase leading-tight">{report?.name}</h1>
                            <p style={{ color: `#${theme.subtext}` }} className="mt-6 font-medium text-lg">Framework: {report?.framework?.toUpperCase()}</p>
                        </div>
                    </div>
                  </div>
                </SlideWrapper>

                {responsesToDisplay.length > 0 && (
                  <SlideWrapper slideNumber={2}>
                      <h2 style={{ color: `#${theme.title}` }} className="text-4xl font-bold mb-10 flex items-center gap-3"><List className="h-8 w-8" /> Report Contents</h2>
                      <ul style={{ color: `#${theme.text}` }} className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6 list-disc pl-6">
                          {responsesToDisplay.map(r => (
                              <li key={r.disclosureId} className="text-sm leading-relaxed pr-6">
                                  <strong>{r.disclosureId}:</strong> {disclosureMap[r.disclosureId]?.title || 'Standard Requirement'}
                              </li>
                          ))}
                      </ul>
                  </SlideWrapper>
                )}

                {report?.introduction && (
                  <SlideWrapper slideNumber={responsesToDisplay.length > 0 ? 3 : 2}>
                    <h2 style={{ color: `#${theme.title}` }} className="text-4xl font-bold mb-10">Executive Introduction</h2>
                    <div style={{ color: `#${theme.text}` }} className="text-lg leading-relaxed whitespace-pre-wrap line-clamp-[12]">
                      {report.introduction}
                    </div>
                  </SlideWrapper>
                )}

                {responsesToDisplay.slice(0, 3).map((resp, i) => {
                    const disclosure = disclosureMap[resp.disclosureId] || { title: "Requirement", questions: [] };
                    const answers = resp.answer?.split("\n\n") || [];
                    let baseSlideCount = 2; 
                    if (report?.introduction) baseSlideCount += 1;

                    return (
                      <SlideWrapper key={i} slideNumber={i + baseSlideCount + 1}>
                          <div className="flex-1 overflow-y-auto pr-2 scrollbar-hide space-y-8">
                            <h2 style={{ color: `#${theme.accent}` }} className="text-2xl font-bold mb-4">
                               {resp.disclosureId}: {disclosure.title}
                            </h2>
                            {disclosure.questions.map((q, idx) => {
                                const ansVal = answers[idx]?.trim();
                                return (
                                <div key={idx}>
                                    <h3 style={{ color: `#${theme.title}` }} className="text-xl font-bold mb-1">
                                        Requirement {q.label}: {q.title}
                                    </h3>
                                    {q.subQuestion && (
                                        <p style={{ color: `#${theme.subtext}` }} className="mb-3 text-sm italic">Breakdown: {q.subQuestion.replace(/\\n/g, ', ')}</p>
                                    )}
                                    <div style={{ color: `#${theme.text}` }} className="text-base leading-relaxed whitespace-pre-wrap">
                                      {resp.isOmitted ? `[REQUIREMENT OMITTED]\nReason: ${resp.omissionReason}` : (ansVal ? ansVal : "No response provided.")}
                                    </div>
                                </div>
                                )
                            })}
                          </div>
                      </SlideWrapper>
                    );
                })}
                
                {responsesToDisplay.length > 3 && (
                   <div className="text-center pb-10 text-white/50 text-xs font-bold uppercase tracking-widest">
                     + {responsesToDisplay.length - 3} More Slides Generated on Download
                   </div>
                )}
             </div>
          )}
        </div>
      </div>

      {/* Validation Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-0 overflow-hidden text-left transition-colors duration-300" hideCloseButton>
          <div className="bg-slate-50/50 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800 p-6 pb-5 transition-colors">
            <DialogHeader><DialogTitle className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 transition-colors"><Mail className="text-blue-600 dark:text-blue-400" /> Send for Validation</DialogTitle></DialogHeader>
          </div>
          <div className="p-6 space-y-4">
            <Label className="text-sm font-semibold text-slate-700 dark:text-slate-300 transition-colors">Reviewer Email</Label>
            <Input type="email" placeholder="manager@company.com" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-12 transition-colors" autoFocus />
          </div>
          <div className="p-6 pt-2 bg-slate-50/30 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3 transition-colors">
            <Button variant="ghost" className="text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button className="bg-blue-600 dark:bg-blue-500 text-white px-6 shadow-blue-600/20 transition-colors" onClick={handleSendForValidation} disabled={sending || !email}>
              {sending ? <Loader2 className="animate-spin" /> : <><Send className="mr-2 h-4 w-4" /> Send</>}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}