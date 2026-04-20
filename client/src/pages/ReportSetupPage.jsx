import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  FileText, 
  Building2, 
  Lock, 
  ArrowRight, 
  CheckCircle2, 
  Calendar,
  Globe2,
  BookOpen,
  XCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

const complianceInfo = [
  { 
    id: "in_accordance",
    title: "In Accordance", 
    icon: Globe2,
    description: "Provide a comprehensive picture of significant impacts. Requires compliance with all GRI reporting requirements.", 
  }, 
  { 
    id: "reference",
    title: "GRI Reference", 
    icon: BookOpen,
    description: "Report with reference to specific standards. Ideal if you only want to use selected metrics for specific topics.", 
  }, 
  { 
    id: "none",
    title: "No Compliance", 
    icon: XCircle,
    description: "Browse and report against GRI metrics internally without strictly adhering to their official compliance requirements.", 
  }
];

const ReportSetupPage = () => {
  const navigate = useNavigate();
  const { id, framework } = useParams();

  const normalizedFramework = framework?.toLowerCase();
  const isGRI = normalizedFramework === "gri";

  const [reportType, setReportType] = useState("standard");
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedCompliance, setSelectedCompliance] = useState("");
  const [loading, setLoading] = useState(false);

  // COMBINED SUBMISSION LOGIC
  const handleCreateReport = async () => {
    if (!name || !from || !to) {
      alert("Please complete all required fields.");
      return;
    }

    if (new Date(from) > new Date(to)) {
      alert("Invalid reporting period. 'From' date must be before 'To' date.");
      return;
    }

    if (isGRI && !selectedCompliance) {
      alert("Please select a GRI compliance level.");
      return;
    }

    setLoading(true);

    try {
      // 1. Create the report
      const createRes = await fetch(`${import.meta.env.VITE_API_URL}/api/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surveyId: id,
          framework: normalizedFramework,
          type: reportType,
          name,
          periodFrom: from,
          periodTo: to,
        }),
      });

      const data = await createRes.json();
      const newReportId = data.reportId;

      // 2. If GRI, patch the compliance level immediately
      if (isGRI) {
        await fetch(`${import.meta.env.VITE_API_URL}/api/reports/${newReportId}/compliance`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ complianceLevel: selectedCompliance }),
        });

        // 3a. Route for GRI based on compliance
        if (selectedCompliance === "in_accordance") {
          navigate(`/app/report/${newReportId}/gri/setup/info`);
        } else {
          navigate(`/app/report/${newReportId}/materiality`);
        }
      } else {
        // 3b. Route for SASB
        navigate(`/app/report/${newReportId}/${normalizedFramework}/setup/info`);
      }

    } catch (error) {
      console.error(error);
      alert("Failed to configure and create report.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans flex flex-col selection:bg-blue-100 selection:text-blue-900">
      
      <ReportWorkflowHeader currentStep={0} />

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-6 py-12 flex flex-col gap-12 pb-32">
        
        {/* Page Title */}
        <div className="text-center space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="inline-flex items-center justify-center px-3 py-1 mb-2 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-widest">
            Step 1 of Setup
          </div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
            Configure Your {normalizedFramework?.toUpperCase()} Report
          </h1>
          <p className="text-lg text-slate-500 max-w-xl mx-auto">
            Let's establish the foundation of your sustainability disclosure.
          </p>
        </div>

        {/* Section 1: Report Type */}
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-6 duration-700">
          <Label className="text-sm font-bold text-slate-400 uppercase tracking-wider ml-1">1. Report Structure</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Standard Report */}
            <div
              onClick={() => setReportType("standard")}
              className={cn(
                "group relative p-6 rounded-2xl cursor-pointer transition-all duration-300 border-2 overflow-hidden bg-white",
                reportType === "standard"
                  ? "border-blue-600 shadow-lg shadow-blue-900/5 ring-1 ring-blue-600/20"
                  : "border-transparent shadow-sm hover:shadow-md hover:border-blue-200"
              )}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={cn(
                  "p-3 rounded-xl transition-colors", 
                  reportType === "standard" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500 group-hover:text-blue-600 group-hover:bg-blue-50"
                )}>
                  <FileText className="h-6 w-6" />
                </div>
                <div className={cn(
                  "h-6 w-6 rounded-full border-2 flex items-center justify-center transition-colors",
                  reportType === "standard" ? "border-blue-600 bg-blue-600" : "border-slate-200"
                )}>
                  {reportType === "standard" && <CheckCircle2 className="h-4 w-4 text-white" />}
                </div>
              </div>
              <h3 className="font-bold text-xl text-slate-900 mb-1">Standard Report</h3>
              <p className="text-sm text-slate-500 leading-relaxed">Single organization sustainability disclosure for standard compliance.</p>
            </div>

            {/* Entity Report (Disabled) */}
            <div className="relative p-6 rounded-2xl border-2 border-transparent bg-slate-50 opacity-60 cursor-not-allowed">
              <div className="absolute top-5 right-5">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider bg-slate-200 text-slate-600 px-2.5 py-1 rounded-full">
                  <Lock className="h-3 w-3" /> Upgrade
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-200 text-slate-400 w-fit mb-4">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-xl text-slate-500 mb-1">Entity Report</h3>
              <p className="text-sm text-slate-400 leading-relaxed">Multi-entity or subsidiary consolidation for enterprise networks.</p>
            </div>

          </div>
        </div>

        {/* Section 2: Core Details */}
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <Label className="text-sm font-bold text-slate-400 uppercase tracking-wider ml-1">2. Core Details</Label>
          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm space-y-8">
            
            <div className="space-y-3">
              <Label htmlFor="name" className="text-base font-semibold text-slate-800">
                What should we call this report?
              </Label>
              <Input
                id="name"
                placeholder="e.g., 2025 Annual Sustainability Report"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-slate-50/50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-14 text-lg shadow-inner"
              />
            </div>

            <div className="space-y-3">
              <Label className="text-base font-semibold text-slate-800">
                Reporting Period
              </Label>
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative w-full">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <Input
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="pl-12 bg-slate-50/50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-14 text-base shadow-inner w-full"
                  />
                  <span className="absolute -top-2 left-4 bg-white px-1 text-[10px] font-bold uppercase text-slate-400 tracking-wider">Start</span>
                </div>
                <div className="text-slate-300 font-medium hidden sm:block">—</div>
                <div className="relative w-full">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <Input
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="pl-12 bg-slate-50/50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-14 text-base shadow-inner w-full"
                  />
                  <span className="absolute -top-2 left-4 bg-white px-1 text-[10px] font-bold uppercase text-slate-400 tracking-wider">End</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Section 3: Inline GRI Compliance (Conditional) */}
        {isGRI && (
          <div className="space-y-4 animate-in fade-in zoom-in-95 duration-500">
            <div className="flex items-center justify-between ml-1">
              <Label className="text-sm font-bold text-slate-400 uppercase tracking-wider">3. GRI Compliance</Label>
              <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded-md">Required</span>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {complianceInfo.map((info) => {
                const isSelected = selectedCompliance === info.id;
                const Icon = info.icon;
                return (
                  <div 
                    key={info.id}
                    onClick={() => setSelectedCompliance(info.id)}
                    className={cn(
                      "flex items-start sm:items-center gap-4 p-5 rounded-2xl cursor-pointer transition-all duration-200 border-2 bg-white",
                      isSelected 
                        ? "border-blue-600 shadow-md shadow-blue-900/5 ring-1 ring-blue-600/20" 
                        : "border-transparent shadow-sm hover:shadow-md hover:border-slate-300"
                    )}
                  >
                    <div className={cn(
                      "p-3 rounded-full shrink-0 transition-colors",
                      isSelected ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"
                    )}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <h4 className={cn("font-bold text-lg mb-1", isSelected ? "text-slate-900" : "text-slate-700")}>
                        {info.title}
                      </h4>
                      <p className="text-sm text-slate-500 leading-relaxed">
                        {info.description}
                      </p>
                    </div>
                    <div className={cn(
                      "h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 mt-1 sm:mt-0 transition-colors",
                      isSelected ? "border-blue-600 bg-blue-600" : "border-slate-300"
                    )}>
                      {isSelected && <CheckCircle2 className="h-4 w-4 text-white" />}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

      </main>

      {/* Floating Action Bar */}
      <div className="fixed bottom-6 left-0 md:left-[280px] right-0 z-40 flex justify-center px-6">
        <div className="w-full max-w-3xl bg-white/90 backdrop-blur-xl border border-slate-200/60 shadow-2xl rounded-2xl p-4 flex items-center justify-between">
          <div className="text-sm font-medium text-slate-500 hidden sm:block pl-2">
            {!name || !from || !to || (isGRI && !selectedCompliance) 
              ? "Complete all fields to proceed." 
              : "Ready to create report."}
          </div>
          <Button
            onClick={handleCreateReport}
            disabled={loading || !name || !from || !to || (isGRI && !selectedCompliance)}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 rounded-xl text-base font-bold shadow-lg shadow-blue-600/20 transition-all group"
          >
            {loading ? "Creating Report..." : (
              <>Create Report <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" /></>
            )}
          </Button>
        </div>
      </div>

    </div>
  );
};

export default ReportSetupPage;