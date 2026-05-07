/* eslint-disable no-unused-vars */
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslate } from "@/hooks/useTranslate";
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

const ReportSetupPage = () => {
  const t = useTranslate();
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

  const complianceInfo = [
    { 
      id: "in_accordance",
      title: t('report_setup.compliance.in_accordance_title') || "In Accordance", 
      icon: Globe2,
      description: t('report_setup.compliance.in_accordance_desc') || "Fully complies with all requirements of the GRI Standards.", 
    }, 
    { 
      id: "reference",
      title: t('report_setup.compliance.reference_title') || "With Reference", 
      icon: BookOpen,
      description: t('report_setup.compliance.reference_desc') || "Uses selected GRI Standards to report specific information.", 
    }, 
    { 
      id: "none",
      title: t('report_setup.compliance.none_title') || "No Compliance Claim", 
      icon: XCircle,
      description: t('report_setup.compliance.none_desc') || "Reporting data without formal GRI compliance.", 
    }
  ];

  const handleCreateReport = async () => {
    if (!name || !from || !to) {
      alert(t('report_setup.alerts.fill_required') || "Please fill all required fields.");
      return;
    }

    if (new Date(from) > new Date(to)) {
      alert(t('report_setup.alerts.invalid_period') || "Invalid reporting period.");
      return;
    }

    if (isGRI && !selectedCompliance) {
      alert(t('report_setup.alerts.select_compliance') || "Please select a compliance level.");
      return;
    }

    setLoading(true);

    try {
      // 🔥 FIX 1: Grab the user's secure token
      const token = localStorage.getItem('token');

      // 🔥 FIX 2: Send the token in the Headers so the backend doesn't block us!
      const createRes = await fetch(`${import.meta.env.VITE_API_URL}/api/reports`, {
        method: "POST",
        headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}` 
        },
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
      
      // Safety check: Did the backend throw an error?
      if (!createRes.ok) {
          throw new Error(data.error || "Failed to create report");
      }

      const newReportId = data.reportId;

      if (isGRI) {
        // 🔥 FIX 3: Send the token for the compliance update too!
        await fetch(`${import.meta.env.VITE_API_URL}/api/reports/${newReportId}/compliance`, {
          method: "PATCH",
          headers: { 
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}` 
          },
          body: JSON.stringify({ complianceLevel: selectedCompliance }),
        });

        navigate(`/app/report/${newReportId}/gri/setup/info`);
      } else {
        navigate(`/app/report/${newReportId}/${normalizedFramework}/setup/info`);
      }

    } catch (error) {
      console.error(error);
      alert(t('report_setup.alerts.failed') || "Failed to create report. Please check the console.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 font-sans flex flex-col selection:bg-blue-100 selection:text-blue-900 transition-colors duration-300">
      
      <ReportWorkflowHeader currentStep={0} />

      <main className="flex-1 w-full max-w-3xl mx-auto px-6 py-12 flex flex-col gap-12 pb-32">
        
        <div className="text-center space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="inline-flex items-center justify-center px-3 py-1 mb-2 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-bold uppercase tracking-widest transition-colors">
            {t('report_setup.step_count') || "Step 1 of 3"}
          </div>
          <h1 className="text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight transition-colors">
            {t('report_setup.title', { framework: normalizedFramework?.toUpperCase() }) || "Report Details"}
          </h1>
          <p className="text-lg text-slate-500 dark:text-slate-400 max-w-xl mx-auto transition-colors">
            {t('report_setup.subtitle') || "Configure the basics of your sustainability report."}
          </p>
        </div>

        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-6 duration-700 text-left">
          <Label className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider ml-1">{t('report_setup.sections.structure') || "Structure"}</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div
              onClick={() => setReportType("standard")}
              className={cn(
                "group relative p-6 rounded-2xl cursor-pointer transition-all duration-300 border-2 overflow-hidden bg-white dark:bg-slate-900",
                reportType === "standard"
                  ? "border-blue-600 dark:border-blue-500 shadow-lg shadow-blue-900/5 dark:shadow-blue-900/20 ring-1 ring-blue-600/20"
                  : "border-transparent dark:border-slate-800 shadow-sm hover:shadow-md hover:border-blue-200 dark:hover:border-blue-800"
              )}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={cn(
                  "p-3 rounded-xl transition-colors", 
                  reportType === "standard" 
                    ? "bg-blue-600 dark:bg-blue-500 text-white" 
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30"
                )}>
                  <FileText className="h-6 w-6" />
                </div>
                <div className={cn(
                  "h-6 w-6 rounded-full border-2 flex items-center justify-center transition-colors",
                  reportType === "standard" ? "border-blue-600 dark:border-blue-500 bg-blue-600 dark:bg-blue-500" : "border-slate-200 dark:border-slate-700"
                )}>
                  {reportType === "standard" && <CheckCircle2 className="h-4 w-4 text-white" />}
                </div>
              </div>
              <h3 className="font-bold text-xl text-slate-900 dark:text-slate-100 mb-1 transition-colors">{t('report_setup.types.standard_title') || "Standard"}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed transition-colors">{t('report_setup.types.standard_desc') || "Create a single organization report."}</p>
            </div>

            <div className="relative p-6 rounded-2xl border-2 border-transparent dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 opacity-60 cursor-not-allowed transition-colors">
              <div className="absolute top-5 right-5 text-left">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2.5 py-1 rounded-full transition-colors">
                  <Lock className="h-3 w-3" /> {t('report_setup.types.upgrade') || "Upgrade"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 w-fit mb-4 transition-colors">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-xl text-slate-500 dark:text-slate-400 mb-1 transition-colors">{t('report_setup.types.entity_title') || "Multi-Entity"}</h3>
              <p className="text-sm text-slate-400 dark:text-slate-500 leading-relaxed transition-colors">{t('report_setup.types.entity_desc') || "Consolidate data from multiple subsidiaries."}</p>
            </div>

          </div>
        </div>

        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-8 duration-700 text-left">
          <Label className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider ml-1">{t('report_setup.sections.details') || "Details"}</Label>
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-8 transition-colors duration-300">
            
            <div className="space-y-3">
              <Label htmlFor="name" className="text-base font-semibold text-slate-800 dark:text-slate-200">
                {t('report_setup.fields.name_label') || "Report Name"}
              </Label>
              <Input
                id="name"
                placeholder={t('report_setup.fields.name_placeholder') || "e.g. 2025 Sustainability Report"}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-slate-50/50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-100 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-14 text-lg shadow-inner transition-colors"
              />
            </div>

            <div className="space-y-3">
              <Label className="text-base font-semibold text-slate-800 dark:text-slate-200">
                {t('report_setup.fields.period_label') || "Reporting Period"}
              </Label>
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative w-full">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 dark:text-slate-500" />
                  <Input
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="pl-12 bg-slate-50/50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-100 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-14 text-base transition-colors"
                  />
                  <span className="absolute -top-2 left-4 bg-white dark:bg-slate-900 px-1 text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider transition-colors">{t('report_setup.fields.period_start') || "Start Date"}</span>
                </div>
                <div className="text-slate-300 dark:text-slate-700 font-medium hidden sm:block transition-colors">—</div>
                <div className="relative w-full">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 dark:text-slate-500" />
                  <Input
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="pl-12 bg-slate-50/50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-100 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-14 text-base transition-colors"
                  />
                  <span className="absolute -top-2 left-4 bg-white dark:bg-slate-900 px-1 text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider transition-colors">{t('report_setup.fields.period_end') || "End Date"}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {isGRI && (
          <div className="space-y-4 animate-in fade-in zoom-in-95 duration-500 text-left">
            <div className="flex items-center justify-between ml-1">
              <Label className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{t('report_setup.sections.compliance') || "Compliance Level"}</Label>
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-1 rounded-md transition-colors">{t('report_setup.compliance.required') || "Required"}</span>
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
                      "flex items-start sm:items-center gap-4 p-5 rounded-2xl cursor-pointer transition-all duration-200 border-2 bg-white dark:bg-slate-900",
                      isSelected 
                        ? "border-blue-600 dark:border-blue-500 shadow-md shadow-blue-900/5 dark:shadow-blue-900/20 ring-1 ring-blue-600/20" 
                        : "border-transparent dark:border-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700"
                    )}
                  >
                    <div className={cn(
                      "p-3 rounded-full shrink-0 transition-colors",
                      isSelected ? "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    )}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <h4 className={cn("font-bold text-lg mb-1 transition-colors", isSelected ? "text-slate-900 dark:text-slate-100" : "text-slate-700 dark:text-slate-300")}>
                        {info.title}
                      </h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed transition-colors">
                        {info.description}
                      </p>
                    </div>
                    <div className={cn(
                      "h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 mt-1 sm:mt-0 transition-colors",
                      isSelected ? "border-blue-600 dark:border-blue-500 bg-blue-600 dark:bg-blue-500" : "border-slate-300 dark:border-slate-700"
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

      <div className="fixed bottom-6 left-0 md:left-[280px] right-0 z-40 flex justify-center px-6">
        <div className="w-full max-w-3xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/60 dark:border-slate-800 shadow-2xl rounded-2xl p-4 flex items-center justify-between transition-colors duration-300">
          <div className="text-sm font-medium text-slate-500 dark:text-slate-400 hidden sm:block pl-2 transition-colors">
            {!name || !from || !to || (isGRI && !selectedCompliance) 
              ? (t('report_setup.floating_bar.incomplete') || "Please fill all fields to continue")
              : (t('report_setup.floating_bar.ready') || "Ready to create report")}
          </div>
          <Button
            onClick={handleCreateReport}
            disabled={loading || !name || !from || !to || (isGRI && !selectedCompliance)}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white px-8 h-12 rounded-xl text-base font-bold shadow-lg shadow-blue-600/20 transition-all group"
          >
            {loading ? (t('report_setup.floating_bar.loading') || "Creating...") : (
              <>{t('report_setup.floating_bar.create_btn') || "Create Report"} <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" /></>
            )}
          </Button>
        </div>
      </div>

    </div>
  );
};

export default ReportSetupPage;