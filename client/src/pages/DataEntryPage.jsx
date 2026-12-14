/* eslint-disable react-refresh/only-export-components */
/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
import React, { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useTranslate } from "@/hooks/useTranslate";
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  ChevronRight, FileText, ArrowRight, BookOpen, CheckCircle2, Circle,
  LayoutList, Save, Loader2, Send, Upload, EyeOff, ChevronLeft,
  FileUp, Info, ChevronDown, Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import axios from "axios";

// Data Imports
import universalRaw from "../data/universal.json";
import topicRaw from "../data/new_topic.json"; 
import sasbRaw from "../data/newsasbTopics.json"; 

export const formatData = (rawData = [], frameworkType = 'gri') => {
  const map = {};
  if (!rawData || !Array.isArray(rawData)) return map;

  rawData.forEach((row) => {
    const dId = row.id || row.standardCode || row["Standard Code"];
    if (!dId) return;

    const rowId = String(dId).trim();
    let parentId = rowId;

    if (frameworkType === "sasb") {
      const match = rowId.match(/^([^.]+\.\d+)/);
      if (match) parentId = match[1];
    } else if (row.group !== undefined) {
      const parts = rowId.split('-');
      if (parts.length > 2) parentId = parts.slice(0, 2).join('-');
    }

    if (!map[parentId]) {
      map[parentId] = {
        id: parentId,
        title: row.disclosure || row.title || row.topic || parentId,
        topicStandard: row.topicStandard || row.topic || "", 
        sasbIndustry: row.sasbIndustry || row["SASB Industry"] || "General",
        groupName: row.topic || row.group || "General Disclosures",
        guidance: row.guidance || "",
        questions: []
      };
    }

    map[parentId].questions.push({
      id: row.question || row.id || dId,
      label: row.question || row.id || dId,
      title: row.title || row.disclosure || row.question || dId,
      subQuestion: row.subQuestion || row["Sub-question"] || ""
    });
  });

  Object.keys(map).forEach(key => {
     const uniqueQs = [];
     const seenLabels = new Set();
     map[key].questions.forEach(q => {
         if(!seenLabels.has(q.label)) {
             seenLabels.add(q.label);
             uniqueQs.push(q);
         }
     });
     map[key].questions = uniqueQs;
  });

  return map;
};

const DataEntryPage = () => {
  const t = useTranslate();
  const { id, framework } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef(null);
  const currentFramework = framework?.toLowerCase();

  const [answers, setAnswers] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  
  // 🔥 Tracking Compliance Level
  const [complianceLevel, setComplianceLevel] = useState("none");
  
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [requestEmail, setRequestEmail] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestDisclosureId, setRequestDisclosureId] = useState("");

  const [isEvidenceModalOpen, setIsEvidenceModalOpen] = useState(false);
  const [selectedEvidenceRequirement, setSelectedEvidenceRequirement] = useState("");
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [isUploadingEvidence, setIsUploadingEvidence] = useState(false);
  const [extractWithAI, setExtractWithAI] = useState(true);

  const [isOmitModalOpen, setIsOmitModalOpen] = useState(false);
  const [omittedParts, setOmittedParts] = useState([]);
  const [omissionReason, setOmissionReason] = useState("");
  const [isSubmittingOmission, setIsSubmittingOmission] = useState(false);

  const DATABASE = useMemo(() => {
    const buildGroups = (rawData, fw) => {
        const flatMap = formatData(rawData, fw);
        const groups = {};
        Object.values(flatMap).forEach(disclosure => {
            let groupKey = fw === 'sasb' ? disclosure.sasbIndustry : disclosure.groupName;
            if (!groups[groupKey]) groups[groupKey] = { name: groupKey, disclosures: [] };
            groups[groupKey].disclosures.push(disclosure);
        });
        return Object.values(groups);
    };
    if (currentFramework === 'sasb') return { sasb: buildGroups(sasbRaw || [], "sasb") };
    return { universal: buildGroups(universalRaw, "gri"), topic: buildGroups(topicRaw, "gri") };
  }, [currentFramework]);

  const selections = location.state?.selections || { universal: [], topic: [], sasb: [], custom: [] };

  useEffect(() => {
    const fetchExistingData = async () => {
      try {
        setIsFetching(true);
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/reports/${id}/full`);
        const data = res.data;
        
        // 🔥 LOAD COMPLIANCE LEVEL AND NORMALIZE IT TO LOWERCASE FOR BULLETPROOF CHECKING
        if (data.compliance) {
          setComplianceLevel(data.compliance.toLowerCase().replace(/ /g, '_'));
        }

        if (data.responses && data.responses.length > 0) {
          const loadedAnswers = {};
          data.responses.forEach(resp => {
            const parts = resp.answer ? resp.answer.split("\n\n") : [];
            parts.forEach((part, idx) => { loadedAnswers[`${resp.disclosureId}_${idx}`] = part; });
          });
          setAnswers(loadedAnswers);
        }
      } catch (err) { console.error(err); } finally { setIsFetching(false); }
    };
    if (id) fetchExistingData();
  }, [id]);

  const allFlattenedDisclosures = useMemo(() => {
    if (currentFramework === 'sasb') {
      const sasbList = DATABASE.sasb?.flatMap(g => g.disclosures) || [];
      const sSasb = selections.sasb || [];
      return sasbList.filter(d => sSasb.includes(d.topicStandard));
    } else {
      const uni = DATABASE.universal?.flatMap(g => g.disclosures) || [];
      const top = DATABASE.topic?.flatMap(g => g.disclosures) || [];
      const sUni = selections?.universal || [];
      const sTop = selections?.topic || [];
      return [...uni, ...top].filter(d => sUni.includes(d.id) || sTop.includes(d.id));
    }
  }, [DATABASE, selections, currentFramework]);

  const [activeSubId, setActiveSubId] = useState(() => allFlattenedDisclosures.length > 0 ? allFlattenedDisclosures[0].id : "");
  
  const currentDisclosure = allFlattenedDisclosures.find(d => d.id === activeSubId) || allFlattenedDisclosures[0] || null;
  const currentIndex = allFlattenedDisclosures.findIndex(d => d.id === activeSubId);
  const isLastDisclosure = currentIndex === allFlattenedDisclosures.length - 1;
  const progressPercentage = allFlattenedDisclosures.length > 0 ? Math.round(((currentIndex) / allFlattenedDisclosures.length) * 100) : 0;

  // 🔥 THE LOGIC RULE: Determine if we should completely block omissions
  const isStrictCompliance = currentFramework === 'gri' && complianceLevel === 'in_accordance';

  const handleSendRequest = async () => {
    if (!requestEmail) return;
    setIsSaving(true); 
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/reports/${id}/request-data`, {
        disclosureId: requestDisclosureId, email: requestEmail, message: requestMessage
      });
      alert("Email request sent successfully!");
      setIsRequestModalOpen(false);
    } catch (err) { alert("Failed to send request."); } finally { setIsSaving(false); }
  };

  const handleAIGenerate = async () => {
    if (allFlattenedDisclosures.length === 0) return;
    if (!window.confirm("This will generate AI responses for ALL sections in this report. This may take a minute. Do you want to proceed?")) return;

    setIsGeneratingAI(true);
    let currentAnswers = { ...answers }; 

    try {
      for (const disclosure of allFlattenedDisclosures) {
        const payload = {
          framework: currentFramework,
          disclosureId: disclosure.id,
          disclosureTitle: disclosure.title,
          questions: disclosure.questions.map(q => ({ id: q.id, title: q.title, subQuestion: q.subQuestion }))
        };

        try {
          const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/reports/${id}/generate-ai`, payload);
          const generatedAnswers = res.data.answers; 
          if (generatedAnswers && Array.isArray(generatedAnswers)) {
            generatedAnswers.forEach((ans, idx) => { currentAnswers[`${disclosure.id}_${idx}`] = ans; });
            setAnswers({ ...currentAnswers }); 
          }
        } catch (apiErr) {
          console.error(`Failed to generate AI for ${disclosure.id}:`, apiErr);
        }
      }
      alert("AI Auto-Fill complete for all sections!");
    } catch (err) { 
      alert("A critical error occurred while generating AI responses."); 
    } finally { 
      setIsGeneratingAI(false); 
    }
  };

  const handleUploadEvidence = async () => {
    if (!evidenceFile || !selectedEvidenceRequirement) return;
    setIsUploadingEvidence(true);

    // 1. Grab the token from local storage!
    const token = localStorage.getItem("token");

    // Helper for headers
    const authHeaders = {
      Authorization: `Bearer ${token}`
    };

    try {
        if (extractWithAI) {
            const reqIndex = currentDisclosure.questions.findIndex(q => q.id === selectedEvidenceRequirement);
            const targetQuestion = currentDisclosure.questions[reqIndex];
            const extractionPrompt = `Please review this document and extract data specifically related to: "${targetQuestion.title}". Details: "${targetQuestion.subQuestion}". Summarize the findings clearly to be used in an ESG report.`;
            
            const formData = new FormData();
            formData.append('document', evidenceFile);
            formData.append('prompt', extractionPrompt);

            try {
                // ADDED AUTH HEADER HERE
                const extractRes = await axios.post(`${import.meta.env.VITE_API_URL}/api/extract`, formData, { 
                  headers: { 
                    'Content-Type': 'multipart/form-data',
                    ...authHeaders
                  } 
                });
                
                let extractedText = "";
                if (extractRes.data && typeof extractRes.data === 'object') {
                    extractedText = Object.entries(extractRes.data).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join('\n');
                } else {
                    extractedText = String(extractRes.data);
                }
                setAnswers(prev => ({ ...prev, [`${activeSubId}_${reqIndex}`]: extractedText }));
            } catch (extErr) {
                alert("File uploaded successfully, but AI extraction failed.");
            }
        }

        // ADDED AUTH HEADER HERE
        const { data: { uploadUrl, publicUrl } } = await axios.get(`${import.meta.env.VITE_API_URL}/api/reports/upload-url`, {
            params: { fileName: evidenceFile.name, fileType: evidenceFile.type, reportId: id },
            headers: authHeaders
        });
        
        // Straight to Google Cloud Storage: the signed URL is the credential. Use fetch, not axios,
        // so the global interceptor doesn't attach (and leak) the user's login token to Google.
        const put = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": evidenceFile.type }, body: evidenceFile });
        if (!put.ok) throw new Error(`Storage upload failed (${put.status})`);
        
        // ADDED AUTH HEADER HERE
        await axios.post(`${import.meta.env.VITE_API_URL}/api/reports/${id}/evidence`, {
            disclosureId: activeSubId, requirementId: selectedEvidenceRequirement, evidenceUrl: publicUrl
        }, {
            headers: authHeaders
        });

        alert(extractWithAI ? "Evidence uploaded and data automatically extracted!" : "Evidence uploaded successfully!");
        setIsEvidenceModalOpen(false);
        setEvidenceFile(null);
    } catch (err) { 
        console.error(err);
        alert("Upload failed. Check console for details."); 
    } finally { 
        setIsUploadingEvidence(false); 
    }
  };

  const handleConfirmOmission = async () => {
    if (omittedParts.length === 0) return;
    setIsSubmittingOmission(true);

    // Provide a fallback if they chose not to type a reason
    const finalReason = omissionReason.trim() === "" ? "Omitted without providing a reason." : omissionReason;

    try {
        const promises = omittedParts.map(partId => 
            axios.post(`${import.meta.env.VITE_API_URL}/api/reports/${id}/responses`, {
                disclosureId: partId, reason: finalReason, isOmitted: true, answer: null, isCompleted: true
            })
        );
        await Promise.all(promises);
        alert("Omission saved successfully!");
        setIsOmitModalOpen(false);
    } catch (err) { alert("Error saving omission"); } finally { setIsSubmittingOmission(false); }
  };

  const handleNext = async () => {
    if (!currentDisclosure) return;
    setIsSaving(true);
    try {
      const savePromises = allFlattenedDisclosures.map(disclosure => {
        const relatedAnswersArray = disclosure.questions.map((_, idx) => answers[`${disclosure.id}_${idx}`] || "");
        if (relatedAnswersArray.some(ans => ans.trim() !== "")) {
           return axios.post(`${import.meta.env.VITE_API_URL}/api/reports/${id}/responses`, {
             disclosureId: disclosure.id,
             answer: relatedAnswersArray.join("\n\n"),
             isCompleted: true
           });
        }
        return Promise.resolve();
      });

      await Promise.all(savePromises);

      if (isLastDisclosure) navigate(`/app/report/${id}/design`);
      else setActiveSubId(allFlattenedDisclosures[currentIndex + 1].id);
    } catch (err) { alert("Save failed."); } finally { setIsSaving(false); }
  };

  const handlePrev = () => { if (currentIndex > 0) setActiveSubId(allFlattenedDisclosures[currentIndex - 1].id); };

  const renderSidebarTimeline = (title, groups, category) => {
    const relevantGroups = groups.filter(g => g.disclosures.some(d => {
        if (currentFramework === 'sasb') return (selections.sasb || []).includes(d.topicStandard);
        return (selections[category] || []).includes(d.id);
      }));
    if (relevantGroups.length === 0) return null;
    
    return (
      <div className="mb-10 text-left">
        <h4 className="text-xs font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 px-2">{title}</h4>
        <div className="relative border-l-2 border-slate-100 dark:border-slate-800 ml-4 space-y-8">
          {relevantGroups.map((group) => {
            const selectedInGroup = group.disclosures.filter(d => {
              if (currentFramework === 'sasb') return (selections.sasb || []).includes(d.topicStandard);
              return (selections[category] || []).includes(d.id);
            });
            const isSASB = currentFramework === 'sasb';
            const groupBadge = isSASB ? group.name.substring(0, 3).toUpperCase() : group.name.split(' ')[0];
            const groupLabel = isSASB ? group.name : group.name.replace(groupBadge, '').trim();

            return (
              <div key={group.name} className="relative">
                <div className="absolute -left-[9px] top-1 h-4 w-4 rounded-full bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 transition-colors"></div>
                <div className="pl-6 mb-3">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{groupBadge}</span>
                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 leading-tight mt-0.5">{groupLabel}</p>
                </div>
                <div className="space-y-1.5 pl-4">
                  {selectedInGroup.map(d => (
                    <button key={d.id} onClick={() => setActiveSubId(d.id)} className={cn("w-full flex items-center gap-3 p-2.5 rounded-xl transition-all text-left", activeSubId === d.id ? "bg-blue-600 text-white shadow-md" : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400")}>
                      {activeSubId === d.id ? <ChevronRight className="h-4 w-4 shrink-0" /> : <Circle className="h-4 w-4 text-slate-300 dark:text-slate-600 shrink-0 transition-colors" />}
                      <div className="flex flex-col truncate">
                        <span className={cn("text-[10px] font-bold uppercase transition-colors", activeSubId === d.id ? "text-blue-200" : "text-slate-400 dark:text-slate-500")}>{d.id}</span>
                        <span className={cn("text-sm font-semibold truncate transition-colors", activeSubId === d.id ? "text-white" : "text-slate-700 dark:text-slate-300")}>{d.title}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (isFetching) return <div className="h-screen w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 transition-colors"><Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" /></div>;

  if (!currentDisclosure) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">No Disclosures Selected</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">You did not select any requirements to report on.</p>
        <Button onClick={() => navigate(-1)}>Go Back and Select</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-slate-950 font-sans selection:bg-blue-100 selection:text-blue-900 transition-colors duration-300">
      <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 fixed top-0 left-0 z-50 transition-colors">
        <div className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-500 ease-out" style={{ width: `${progressPercentage}%` }}></div>
      </div>
      <ReportWorkflowHeader currentStep={2} />
      <div className="flex flex-1 overflow-hidden mt-1.5 text-left">
        <aside className="w-[320px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-10 shadow-sm transition-colors">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3 bg-slate-50/50 dark:bg-slate-800/50 transition-colors">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg transition-colors"><LayoutList className="h-5 w-5" /></div>
            <div>
              <h2 className="font-bold text-slate-900 dark:text-slate-100 transition-colors">Report Contents</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium transition-colors">{allFlattenedDisclosures.length} Metrics Selected</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
            {currentFramework === 'sasb' ? renderSidebarTimeline("SASB Standards", DATABASE.sasb, 'sasb') : (
              <>{renderSidebarTimeline("Universal Standards", DATABASE.universal, 'universal')}{renderSidebarTimeline("Topic Standards", DATABASE.topic, 'topic')}</>
            )}
          </div>
        </aside>
        <main id="scrollable-main" className="flex-1 overflow-y-auto bg-[#F8FAFC] dark:bg-slate-950 transition-colors">
          <div className="max-w-5xl mx-auto py-8 px-6 lg:px-10 pb-32">
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
              
              <div className="flex flex-col items-start gap-6 mb-8">
                <div className="flex items-start sm:items-center gap-4 w-full">
                  <div className="flex items-center justify-center bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800 text-blue-700 dark:text-blue-400 font-bold rounded-lg px-4 py-2 text-lg shadow-sm shrink-0 transition-colors">
                    {currentDisclosure.id}
                  </div>
                  <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight leading-snug transition-colors">
                    {currentDisclosure.title}
                  </h1>
                </div>
                
                <div className="flex flex-wrap items-center gap-3 w-full">
                  <Button variant="outline" onClick={handleAIGenerate} disabled={isGeneratingAI} className="bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg h-10 px-4 font-bold shadow-sm transition-all">
                    {isGeneratingAI ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                    {isGeneratingAI ? "Generating All..." : "AI Auto-Fill All"}
                  </Button>
                  <Button variant="outline" onClick={() => { setRequestDisclosureId(currentDisclosure.id); setIsRequestModalOpen(true); }} className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg h-10 px-4 font-semibold shadow-sm transition-colors">
                    <Send className="h-4 w-4 mr-2 text-blue-500 dark:text-blue-400" /> Request Data
                  </Button>
                  <Button variant="outline" onClick={() => { setSelectedEvidenceRequirement(currentDisclosure.questions[0]?.id); setIsEvidenceModalOpen(true); }} className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg h-10 px-4 font-semibold shadow-sm transition-colors">
                    <Upload className="h-4 w-4 mr-2 text-emerald-500 dark:text-emerald-400" /> Upload Evidence
                  </Button>
                  
                  {/* 🔥 If NOT strict compliance, show the Omit button */}
                  {!isStrictCompliance && (
                    <Button variant="outline" onClick={() => setIsOmitModalOpen(true)} className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg h-10 px-4 font-semibold shadow-sm transition-colors">
                      <EyeOff className="h-4 w-4 mr-2 text-slate-400 dark:text-slate-500" /> Omit
                    </Button>
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl shadow-slate-200/40 dark:shadow-none border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors">
                {currentDisclosure.guidance && (
                  <div className="px-8 sm:px-12 py-6 bg-amber-50/50 dark:bg-amber-900/20 border-b border-slate-100 dark:border-slate-800 transition-colors">
                    <div className="flex gap-4">
                      <BookOpen className="h-6 w-6 text-amber-600 dark:text-amber-500 shrink-0 mt-1" />
                      <div>
                        <h4 className="text-sm font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-2">Official Guidance</h4>
                        <p className="text-[15px] text-amber-900/80 dark:text-amber-300/80 leading-relaxed whitespace-pre-wrap">{currentDisclosure.guidance}</p>
                      </div>
                    </div>
                  </div>
                )}
                <div className="px-8 sm:px-12 py-10 space-y-10">
                  {currentDisclosure.questions.map((q, idx) => (
                      <div key={idx} className="group relative">
                        <div className={cn("absolute -left-6 top-1 transition-all duration-300", (answers[`${activeSubId}_${idx}`] || "").trim().length > 0 ? "opacity-100 scale-100" : "opacity-0 scale-50")}><CheckCircle2 className="h-4 w-4 text-emerald-500" /></div>
                        <div className="mb-3">
                          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1 transition-colors">Requirement {q.label}</span>
                          <label className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-snug cursor-pointer transition-colors" htmlFor={`${activeSubId}_${idx}`}>{q.title}</label>
                          {q.subQuestion && (<p className="text-sm font-medium text-blue-600 dark:text-blue-400 mt-1.5 whitespace-pre-wrap leading-relaxed transition-colors">{q.subQuestion}</p>)}
                        </div>
                        <Textarea id={`${activeSubId}_${idx}`} className="w-full bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 focus-visible:bg-white dark:focus-visible:bg-slate-900 text-slate-800 dark:text-slate-200 rounded-xl p-5 min-h-[160px] shadow-inner text-base mt-2 transition-colors" placeholder="Draft your response here or click 'AI Auto-Fill All'..." value={answers[`${activeSubId}_${idx}`] || ""} onChange={(e) => setAnswers({...answers, [`${activeSubId}_${idx}`]: e.target.value})} />
                      </div>
                  ))}
                </div>
                <div className="px-8 sm:px-12 py-6 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between transition-colors">
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2 transition-colors"><Save className="h-4 w-4" /> Auto-saving enabled</p>
                  <div className="flex gap-3">
                    <Button variant="ghost" onClick={handlePrev} disabled={currentIndex === 0} className="rounded-xl px-6 font-semibold text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors"><ChevronLeft className="h-4 w-4 mr-1.5" /> Previous disclosure</Button>
                    <Button onClick={handleNext} disabled={isSaving || isGeneratingAI} className={cn("h-12 px-8 rounded-xl text-base font-bold shadow-md transition-colors", isLastDisclosure ? "bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600" : "bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500")}>
                      {isSaving ? "Saving..." : isLastDisclosure ? "Finish & Review" : "Next disclosure"}
                      {!isSaving && <ArrowRight className="ml-2 h-5 w-5" />}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* --- MODALS --- */}
      <Dialog open={isRequestModalOpen} onOpenChange={setIsRequestModalOpen}>
        <DialogContent className="sm:max-w-[550px] bg-white dark:bg-slate-900 rounded-3xl p-0 overflow-hidden text-left border border-slate-200 dark:border-slate-800 shadow-2xl transition-colors duration-300">
          <div className="bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800 p-8 pb-6 transition-colors">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100 transition-colors">Request Data</DialogTitle>
              <DialogDescription className="text-slate-500 dark:text-slate-400 mt-2 text-base transition-colors">This request contains only the selected disclosure with report name.</DialogDescription>
            </DialogHeader>
          </div>
          <div className="p-8 space-y-6">
            <div className="space-y-2.5">
              <Label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase transition-colors">Select disclosures</Label>
              <Select value={requestDisclosureId} onValueChange={setRequestDisclosureId}>
                <SelectTrigger className="h-14 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-xl focus:ring-blue-600 dark:focus:ring-blue-500 transition-colors">
                  <SelectValue placeholder="Select section to request data" />
                </SelectTrigger>
                <SelectContent className="rounded-xl shadow-xl dark:bg-slate-900 dark:border-slate-800">
                  {allFlattenedDisclosures.map(d => <SelectItem key={d.id} value={d.id} className="dark:text-slate-200 dark:focus:bg-slate-800">{d.id}: {d.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2.5">
              <Label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase text-left transition-colors">Send request to <span className="text-red-500">*</span></Label>
              <Input type="email" placeholder="Email" value={requestEmail} onChange={(e) => setRequestEmail(e.target.value)} className="h-14 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-xl focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 transition-colors" />
            </div>
            <div className="space-y-2.5">
              <Label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase text-left transition-colors">Message</Label>
              <Textarea placeholder="Message" value={requestMessage} onChange={(e) => setRequestMessage(e.target.value)} className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-xl min-h-[120px] transition-colors" />
            </div>
          </div>
          <div className="p-8 pt-0 flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setIsRequestModalOpen(false)} className="rounded-xl h-12 px-6 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">Cancel</Button>
            <Button onClick={handleSendRequest} disabled={!requestEmail || isSaving} className="bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white rounded-xl h-12 px-8 font-bold shadow-lg transition-colors">Send Request</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isEvidenceModalOpen} onOpenChange={setIsEvidenceModalOpen}>
        <DialogContent className="sm:max-w-[700px] bg-white dark:bg-slate-900 rounded-3xl p-0 overflow-hidden text-left border border-slate-200 dark:border-slate-800 shadow-2xl transition-colors duration-300">
          <div className="p-8 space-y-6">
            <DialogHeader className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-row items-center justify-between transition-colors">
              <DialogTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100 transition-colors">Upload Evidence</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin">
              {currentDisclosure?.questions.map((q) => (
                <div key={q.id} onClick={() => setSelectedEvidenceRequirement(q.id)} className={cn("flex items-start gap-4 p-4 rounded-2xl cursor-pointer transition-all border-2", selectedEvidenceRequirement === q.id ? "border-emerald-500 dark:border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-900/20 shadow-sm" : "border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50")}>
                  <div className="mt-1 shrink-0">{selectedEvidenceRequirement === q.id ? <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" /> : <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600" />}</div>
                  <div className="flex flex-col min-w-0"><span className={cn("text-sm font-bold mb-0.5", selectedEvidenceRequirement === q.id ? "text-emerald-700 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500")}>{q.label}</span><p className={cn("text-sm leading-relaxed break-words", selectedEvidenceRequirement === q.id ? "text-emerald-900 dark:text-emerald-300 font-medium" : "text-slate-600 dark:text-slate-300")}>{q.title}</p></div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3 pt-2">
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input type="checkbox" checked={extractWithAI} onChange={() => setExtractWithAI(!extractWithAI)} className="sr-only peer" />
                <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 dark:peer-checked:bg-emerald-500"></div>
              </label>
              <div className="flex items-center gap-1.5"><Sparkles className={cn("h-4 w-4", extractWithAI ? "text-amber-400" : "text-slate-300 dark:text-slate-600")} /><span className={cn("text-sm font-semibold transition-colors", extractWithAI ? "text-slate-800 dark:text-slate-200" : "text-slate-400 dark:text-slate-500")}>Auto-extract answer from this file using AI</span></div>
            </div>
            <div onClick={() => fileInputRef.current?.click()} className={cn("border-2 border-dashed rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6 transition-all cursor-pointer group", evidenceFile ? "border-emerald-400 dark:border-emerald-500 bg-emerald-50/30 dark:bg-emerald-900/20" : "border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 hover:bg-slate-50 dark:hover:bg-slate-900")}>
              <input type="file" ref={fileInputRef} className="hidden" accept="application/pdf,image/png,image/jpeg,image/jpg,image/webp" onChange={(e) => setEvidenceFile(e.target.files[0])} />
              <div className="flex items-center gap-5">
                <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 group-hover:scale-110 transition-transform"><FileUp className="h-8 w-8 text-emerald-500 dark:text-emerald-400" /></div>
                <div className="min-w-0"><p className="text-lg font-bold text-slate-800 dark:text-slate-100 truncate max-w-[250px] transition-colors">{evidenceFile ? evidenceFile.name : "Upload evidence file here"}</p><p className="text-sm text-slate-400 dark:text-slate-500 flex items-center gap-1 transition-colors"><Info className="h-3.5 w-3.5" /> PDF & Images allowed (Max 10MB)</p></div>
              </div>
              <Button disabled={!evidenceFile || isUploadingEvidence} onClick={(e) => { e.stopPropagation(); handleUploadEvidence(); }} className="bg-emerald-500 dark:bg-emerald-600 text-white hover:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl px-8 h-12 font-bold shadow-lg transition-colors">{isUploadingEvidence ? <Loader2 className="h-5 w-5 animate-spin" /> : "Upload"}</Button>
            </div>
            <div className="flex justify-end pt-4"><Button variant="ghost" onClick={() => setIsEvidenceModalOpen(false)} className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl px-10 h-12 font-bold transition-colors">Close</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 🔥 FIX: COMPLETELY REDESIGNED OMISSION MODAL FOR BETTER LAYOUT */}
      <Dialog open={isOmitModalOpen} onOpenChange={setIsOmitModalOpen}>
        <DialogContent className="sm:max-w-[650px] bg-white dark:bg-slate-900 rounded-2xl p-0 overflow-hidden text-left border border-slate-200 dark:border-slate-800 shadow-2xl transition-colors duration-300">
          <div className="p-8 max-h-[90vh] flex flex-col">
            <DialogHeader className="mb-6 shrink-0">
              <DialogTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100 transition-colors">Omission</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6 overflow-y-auto flex-1 pr-2 scrollbar-thin">
              
              <div className="space-y-4">
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 transition-colors">Select parts to omit</h4>
                
                {/* Parent Disclosure */}
                <div onClick={() => setOmittedParts(prev => prev.includes(activeSubId) ? prev.filter(p => p !== activeSubId) : [...prev, activeSubId])} className="flex items-start gap-3 cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors border border-slate-100 dark:border-slate-800">
                    <div className={cn("mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all", omittedParts.includes(activeSubId) ? "bg-blue-600 border-blue-600" : "border-slate-300 dark:border-slate-600")}>
                        {omittedParts.includes(activeSubId) && <div className="h-2 w-2 bg-white rounded-full" />}
                    </div>
                    <div className="flex flex-col min-w-0">
                       <span className="text-slate-900 dark:text-slate-100 font-bold text-base leading-snug">{currentDisclosure.id}</span>
                       <span className="text-slate-600 dark:text-slate-400 text-sm mt-0.5">{currentDisclosure.title}</span>
                    </div>
                </div>

                {/* Child Questions (FIXED LAYOUT) */}
                <div className="pl-4 sm:pl-8 space-y-2">
                    {currentDisclosure?.questions.map((q) => (
                        <div key={q.id} onClick={() => setOmittedParts(prev => prev.includes(q.id) ? prev.filter(p => p !== q.id) : [...prev, q.id])} className="flex items-start gap-3 cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700">
                            <div className={cn("mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all", omittedParts.includes(q.id) ? "bg-blue-600 border-blue-600" : "border-slate-300 dark:border-slate-600")}>
                                {omittedParts.includes(q.id) && <div className="h-2 w-2 bg-white rounded-full" />}
                            </div>
                            
                            {/* 🔥 FIXED: Stacking text to prevent overlapping and broken badges */}
                            <div className="flex flex-col min-w-0 gap-1">
                                <span className="text-slate-700 dark:text-slate-200 font-semibold text-sm leading-snug">{q.title}</span>
                                {q.label && q.label !== q.title && (
                                    <span className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{q.label}</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
              </div>
              
              {/* Optional Reason Input */}
              <div className="space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800 transition-colors mt-6">
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 transition-colors flex items-center justify-between">
                  Reason for omission <span className="text-xs font-normal text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">Optional</span>
                </h4>
                <Textarea placeholder="Provide a reason for omitting these sections (optional)..." className="w-full bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-xl p-4 min-h-[100px] transition-colors" value={omissionReason} onChange={(e) => setOmissionReason(e.target.value)} />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 shrink-0">
              <Button variant="ghost" onClick={() => setIsOmitModalOpen(false)} className="bg-emerald-50 dark:bg-slate-800 text-emerald-700 dark:text-slate-300 hover:bg-emerald-100 dark:hover:bg-slate-700 rounded-xl px-8 h-12 font-bold transition-colors">Cancel</Button>
              <Button disabled={omittedParts.length === 0 || isSubmittingOmission} onClick={handleConfirmOmission} className="bg-blue-600 dark:bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-500 rounded-xl px-10 h-12 font-bold transition-all">{isSubmittingOmission ? "Saving..." : "Confirm"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DataEntryPage;