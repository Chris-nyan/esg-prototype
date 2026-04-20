import { useEffect, useState, useMemo } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

import { PDFViewer } from "@react-pdf/renderer";
import ReportPDFDocument from "@/components/layout/ReportPDFDocument";
import universalRaw from "@/data/universal.json";
import topicRaw from "@/data/topic.json";

// UI Components
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  FileCheck, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  Lock
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function ValidateReportPage() {
  const { token } = useParams();

  const [report, setReport] = useState(null);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [submittedStatus, setSubmittedStatus] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get(`${import.meta.env.VITE_API_URL}/api/reports/validate/${token}`)
      .then((res) => {
        setReport(res.data);

        // Preload existing comment if already validated
        if (res.data.validationComment) {
          setComment(res.data.validationComment);
        }

        // If already validated → lock UI
        if (res.data.validationStatus) {
          setSubmittedStatus(res.data.validationStatus);
        }
      })
      .catch(() => {
        setError("Invalid or expired validation link.");
      });
  }, [token]);

  // --- Memoize the PDF Document to prevent typing re-renders ---
  const MyPDFDocument = useMemo(() => {
    if (!report) return null;
    return (
      <ReportPDFDocument 
        report={report}
        universalRaw={universalRaw}
        topicRaw={topicRaw}
      />
    );
  }, [report]); 
  // ----------------------------------------

  const handleSubmit = async (status) => {
    if (status === "rejected" && !comment.trim()) {
      alert("Please provide a comment detailing the requested changes.");
      return;
    }

    try {
      setLoading(true);

      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/reports/${report.id}/submit-validation`,
        { status, comment }
      );

      setSubmittedStatus(status);

    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.error || "Failed to submit validation");
    } finally {
      setLoading(false);
    }
  };

  // ❌ INVALID TOKEN STATE
  if (error) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-slate-50 p-6 text-center">
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4 shadow-sm">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Access Denied</h2>
        <p className="text-slate-500 text-lg max-w-md">{error}</p>
        <p className="text-slate-400 mt-6 text-sm">Please contact the report owner for a new link.</p>
      </div>
    );
  }

  // ⏳ LOADING STATE
  if (!report) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50">
        <div className="relative flex items-center justify-center mb-4">
          <div className="absolute inset-0 rounded-full blur-xl bg-blue-200 animate-pulse"></div>
          <div className="relative bg-white p-4 rounded-full shadow-md border border-blue-100 text-blue-600">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </div>
        <h2 className="text-xl font-bold text-slate-800">Loading Document</h2>
        <p className="text-slate-500 mt-2 text-sm">Preparing secure validation workspace...</p>
      </div>
    );
  }

  const isLocked = submittedStatus || report.validationStatus;

  return (
    <div className="h-screen flex flex-col md:flex-row bg-slate-50 font-sans overflow-hidden selection:bg-blue-100 selection:text-blue-900">

      {/* LEFT PANEL: Review Actions */}
      <div className="w-full md:w-[360px] lg:w-[400px] bg-white border-r border-slate-200 flex flex-col shrink-0 z-10 shadow-sm relative overflow-y-auto">
        
        {/* Header Area */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3 mb-2">
            <div className={cn(
              "p-2.5 rounded-xl text-white shadow-sm",
              isLocked 
                ? (submittedStatus === "approved" ? "bg-emerald-600" : "bg-amber-500") 
                : "bg-blue-600"
            )}>
              {isLocked && submittedStatus === "approved" ? <ShieldCheck className="h-6 w-6" /> : <FileCheck className="h-6 w-6" />}
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight leading-tight">Report Validation</h2>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5 block">Official Review</span>
            </div>
          </div>
        </div>

        <div className="p-6 flex flex-col flex-1">
          
          <div className="mb-6">
            <h3 className="font-bold text-slate-800 text-sm mb-1">{report.name || "Sustainability Report"}</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Please review the document attached. You can approve the report for finalization or request specific changes.
            </p>
          </div>

          {/* STATUS BADGE (If Locked) */}
          {isLocked && (
            <div className={cn(
              "flex flex-col items-center justify-center p-5 rounded-xl border mb-6 text-center shadow-sm",
              submittedStatus === "approved" 
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-amber-50 border-amber-200 text-amber-800"
            )}>
              {submittedStatus === "approved" ? (
                <CheckCircle2 className="h-8 w-8 mb-2 text-emerald-600" />
              ) : (
                <AlertCircle className="h-8 w-8 mb-2 text-amber-600" />
              )}
              <h4 className="font-bold text-lg mb-1">
                {submittedStatus === "approved" ? "Report Approved" : "Revision Requested"}
              </h4>
              <p className="text-xs font-medium opacity-80 flex items-center gap-1.5">
                <Lock className="h-3 w-3" /> This review is locked and submitted.
              </p>
            </div>
          )}

          {/* COMMENT SECTION */}
          <div className="mb-8 flex-1">
            <Label className="text-sm font-bold text-slate-700 flex items-center gap-2 mb-3">
              <MessageSquare className="h-4 w-4 text-slate-400" />
              Reviewer Comments {(!isLocked) && <span className="text-slate-400 font-normal italic">(Required for changes)</span>}
            </Label>
            
            <Textarea
              placeholder={isLocked ? "No comments provided." : "Add your feedback, corrections, or approval notes here..."}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={isLocked}
              className={cn(
                "w-full rounded-xl p-4 min-h-[160px] text-sm resize-y transition-all",
                isLocked 
                  ? "bg-slate-50 border-slate-200 text-slate-600 cursor-not-allowed" 
                  : "bg-white border-slate-200 focus-visible:ring-blue-600 focus-visible:bg-slate-50 shadow-inner"
              )}
            />
          </div>

          {/* ACTION BUTTONS (Hidden if locked) */}
          {!isLocked && (
            <div className="flex flex-col gap-3 mt-auto border-t border-slate-100 pt-6">
              <Button
                onClick={() => handleSubmit("approved")}
                disabled={loading}
                className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all group"
              >
                {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />}
                {loading ? "Processing..." : "Approve Report"}
              </Button>

              <Button
                variant="outline"
                onClick={() => handleSubmit("rejected")}
                disabled={loading}
                className="w-full h-12 bg-white border-amber-200 text-amber-700 hover:bg-amber-50 hover:text-amber-800 font-bold text-sm rounded-xl transition-all"
              >
                Request Changes
              </Button>
            </div>
          )}

        </div>
      </div>

      {/* RIGHT PANEL: PDF Canvas */}
      <div className="flex-1 bg-slate-200/50 p-4 sm:p-6 overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] opacity-50"></div>
        <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl border border-slate-200 bg-white relative z-10">
          <PDFViewer width="100%" height="100%" className="border-none">
            {MyPDFDocument}
          </PDFViewer>
        </div>
      </div>

    </div>
  );
}