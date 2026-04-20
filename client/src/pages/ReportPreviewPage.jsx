import { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import ReportPDFDocument from "@/components/layout/ReportPDFDocument";
import universalRaw from "@/data/universal.json";
import topicRaw from "@/data/topic.json";
import { PDFViewer, PDFDownloadLink } from "@react-pdf/renderer";
import sasbRaw from "@/data/sasb.json"; // Or whatever you named your converted SASB json file

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { 
  ArrowLeft, 
  Download, 
  Send, 
  Mail, 
  Loader2, 
  CheckCircle2,
  FileCheck
} from "lucide-react";

export default function ReportPreviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    axios.get(`${import.meta.env.VITE_API_URL}/api/reports/${id}/full`)
      .then(res => setReport(res.data))
      .catch(err => console.error("Failed to load report:", err));
  }, [id]);

  // --- THE FIX: Memoize the PDF Document ---
  // This prevents the PDF from re-rendering when you type in the email input
  const MyPDFDocument = useMemo(() => {
    if (!report) return null;
    return (
      <ReportPDFDocument 
        report={report}
        universalRaw={universalRaw}
        topicRaw={topicRaw}
        sasbRaw={sasbRaw} // <--- ADD THIS PROP
      />
    );
  }, [report]); 
  // ----------------------------------------

  const handleSendForValidation = async () => {
    if (!email) {
      alert("Please enter a valid email address.");
      return;
    }

    try {
      setSending(true);

      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/reports/${id}/send-validation`,
        {
          reviewers: [{ email }], 
          emailSubject: "Report Validation Request",
          emailContent: "Please review and validate the attached sustainability report.",
        }
      );

      setIsSuccess(true);
      setTimeout(() => {
        setShowModal(false);
        setIsSuccess(false);
        setEmail("");
      }, 2000);

    } catch (err) {
      console.error(err);
      alert("Failed to send validation request.");
    } finally {
      setSending(false);
    }
  };

  if (!report) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50">
        <div className="relative flex items-center justify-center mb-4">
          <div className="absolute inset-0 rounded-full blur-xl bg-blue-200 animate-pulse"></div>
          <div className="relative bg-white p-4 rounded-full shadow-md border border-blue-100 text-blue-600">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </div>
        <h2 className="text-xl font-bold text-slate-800">Generating Document</h2>
        <p className="text-slate-500 mt-2 text-sm">Compiling your sustainability data into PDF format...</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col md:flex-row bg-slate-50 font-sans overflow-hidden selection:bg-blue-100 selection:text-blue-900">

      {/* LEFT PANEL: Document Actions */}
      <div className="w-full md:w-[320px] lg:w-[380px] bg-white border-r border-slate-200 flex flex-col shrink-0 z-10 shadow-sm relative">
        
        {/* Header Area */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-fit text-slate-500 hover:text-slate-900 hover:bg-slate-100 -ml-2 mb-4 rounded-lg transition-colors" 
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Editor
          </Button>

          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-blue-100 text-blue-700 rounded-xl">
              <FileCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight leading-tight">Document Preview</h2>
              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                Draft Status
              </span>
            </div>
          </div>
        </div>

        {/* Info & Actions */}
        <div className="p-6 flex flex-col flex-1 overflow-y-auto">
          
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 mb-8">
            <h3 className="font-bold text-slate-800 text-sm mb-1">{report.name || "Untitled Report"}</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Review your generated PDF. Once you are satisfied with the layout and content, you can download it or send it directly to stakeholders for final validation.
            </p>
          </div>

          <div className="space-y-4 mt-auto">
            {/* DOWNLOAD BUTTON (Uses memoized PDF) */}
            <PDFDownloadLink
              document={MyPDFDocument}
              fileName={`${report.name || "Sustainability_Report"}.pdf`}
              className="flex items-center justify-center w-full bg-white border-2 border-slate-200 hover:border-blue-400 hover:bg-blue-50 text-slate-700 hover:text-blue-700 h-12 rounded-xl text-sm font-bold transition-all shadow-sm group"
            >
              {({ loading }) => (
                loading ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin text-slate-400" /> Preparing PDF...</>
                ) : (
                  <><Download className="h-4 w-4 mr-2 text-slate-400 group-hover:text-blue-600 transition-colors" /> Download Local Copy</>
                )
              )}
            </PDFDownloadLink>

            {/* VALIDATE BUTTON */}
            <Button
              onClick={() => setShowModal(true)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 rounded-xl text-sm font-bold shadow-lg shadow-blue-600/20 transition-all group"
            >
              <Send className="h-4 w-4 mr-2 group-hover:-translate-y-1 group-hover:translate-x-1 transition-transform" />
              Request Validation
            </Button>
          </div>

        </div>
      </div>

      {/* RIGHT PANEL: PDF Canvas (Uses memoized PDF) */}
      <div className="flex-1 bg-slate-200/50 p-4 sm:p-6 overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] opacity-50"></div>
        <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl border border-slate-200 bg-white relative z-10">
          <PDFViewer width="100%" height="100%" className="border-none">
            {MyPDFDocument}
          </PDFViewer>
        </div>
      </div>

      {/* VALIDATION MODAL */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="sm:max-w-md bg-white rounded-2xl border-slate-200 shadow-2xl p-0 overflow-hidden" hideCloseButton>
          
          {isSuccess ? (
            <div className="p-10 flex flex-col items-center text-center animate-in zoom-in-95 duration-300">
              <div className="h-16 w-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              </div>
              <DialogTitle className="text-xl font-bold text-slate-900">Request Sent!</DialogTitle>
              <DialogDescription className="mt-2 text-slate-500">
                The validation request has been successfully sent to the reviewer.
              </DialogDescription>
            </div>
          ) : (
            <>
              <div className="bg-slate-50/50 border-b border-slate-100 p-6 pb-5">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <Mail className="h-5 w-5 text-blue-600" /> Request Validation
                  </DialogTitle>
                  <DialogDescription className="text-slate-500 mt-1">
                    Send a secure link to a reviewer so they can approve the contents of this report.
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="p-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reviewerEmail" className="text-sm font-semibold text-slate-700">Reviewer Email Address</Label>
                  <Input
                    id="reviewerEmail"
                    type="email"
                    placeholder="e.g., auditor@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-12"
                    autoFocus
                  />
                </div>
              </div>

              <div className="p-6 pt-2 bg-slate-50/30 border-t border-slate-100 flex justify-end gap-3">
                <Button 
                  variant="ghost" 
                  className="text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl font-semibold" 
                  onClick={() => setShowModal(false)}
                  disabled={sending}
                >
                  Cancel
                </Button>
                <Button 
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-6 shadow-md shadow-blue-600/20" 
                  onClick={handleSendForValidation}
                  disabled={sending || !email}
                >
                  {sending ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending...</>
                  ) : (
                    <><Send className="h-4 w-4 mr-2" /> Send Request</>
                  )}
                </Button>
              </div>
            </>
          )}

        </DialogContent>
      </Dialog>

    </div>
  );
}