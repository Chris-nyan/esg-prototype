/* eslint-disable no-unused-vars */
import React, { useState, useMemo, useEffect } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  ChevronRight, 
  FileText, 
  ArrowRight, 
  BookOpen,
  CheckCircle2,
  Circle,
  LayoutList,
  Save,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";

// Import all JSON data
import universalRaw from "../data/universal.json";
import topicRaw from "../data/topic.json";
import sasbRaw from "../data/sasb.json"; 

const DataEntryPage = () => {
  const { id, framework } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const currentFramework = framework?.toLowerCase();

  const formatEntries = (rawData, frameworkType) => {
    const groups = {};
    let lastGroup = "General Disclosures";

    rawData.forEach((row) => {
      if (row.group && row.group.trim() !== "") lastGroup = row.group;
      if (!groups[lastGroup]) groups[lastGroup] = { name: lastGroup, disclosures: {} };

      let parentId = row.id;

      if (frameworkType === "sasb") {
        const match = row.id.match(/^([^.]+\.\d+)/);
        if (match) parentId = match[1];
      } else {
        const parts = row.id.split('-');
        if (parts.length > 2) parentId = parts.slice(0, 2).join('-');
      }

      if (!groups[lastGroup].disclosures[parentId]) {
        groups[lastGroup].disclosures[parentId] = {
          id: parentId,
          groupName: lastGroup,
          title: row.title || row.id,
          questions: [],
          guidance: row.guidance || ""
        };
      }

      const isParentRow = row.id === parentId;
      if (!isParentRow || rawData.filter(r => r.id.startsWith(parentId)).length === 1) {
        groups[lastGroup].disclosures[parentId].questions.push(`${row.id}: ${row.title}`);
      }
    });

    return Object.values(groups).map(g => ({
      ...g,
      disclosures: Object.values(g.disclosures)
    }));
  };

  const DATABASE = useMemo(() => {
    if (currentFramework === 'sasb') {
      return { sasb: formatEntries(sasbRaw || [], "sasb") };
    }
    return {
      universal: formatEntries(universalRaw, "gri"),
      topic: formatEntries(topicRaw, "gri")
    };
  }, [currentFramework]);

  const selections = location.state?.selections || (currentFramework === 'sasb' ? [] : { universal: [], topic: [] });

  const [answers, setAnswers] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isFetching, setIsFetching] = useState(true);

  // 🔥 NEW: Fetch existing answers from the DB on load
  useEffect(() => {
    const fetchExistingData = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/reports/${id}/full`);
        const data = await res.json();
        
        if (data.responses && data.responses.length > 0) {
          const loadedAnswers = {};
          data.responses.forEach(resp => {
            // Split the combined answers back into individual text areas
            const parts = resp.answer ? resp.answer.split("\n\n") : [];
            parts.forEach((part, idx) => {
              loadedAnswers[`${resp.disclosureId}_${idx}`] = part;
            });
          });
          setAnswers(loadedAnswers);
        }
      } catch (err) {
        console.error("Failed to load existing answers", err);
      } finally {
        setIsFetching(false);
      }
    };
    fetchExistingData();
  }, [id]);

  const allFlattenedDisclosures = useMemo(() => {
    if (currentFramework === 'sasb') {
      const sasbList = DATABASE.sasb?.flatMap(g => g.disclosures) || [];
      const selArr = Array.isArray(selections) ? selections : [];
      return sasbList.filter(d => selArr.some(s => d.id.startsWith(s.split(' ')[0])));
    } else {
      const uni = DATABASE.universal?.flatMap(g => g.disclosures) || [];
      const top = DATABASE.topic?.flatMap(g => g.disclosures) || [];
      const sUni = selections?.universal || [];
      const sTop = selections?.topic || [];
      return [...uni, ...top].filter(d => sUni.includes(d.id) || sTop.includes(d.id));
    }
  }, [DATABASE, selections, currentFramework]);

  const [activeSubId, setActiveSubId] = useState(() => 
    allFlattenedDisclosures.length > 0 ? allFlattenedDisclosures[0].id : ""
  );

  const currentDisclosure = allFlattenedDisclosures.find(d => d.id === activeSubId) || allFlattenedDisclosures[0];
  const currentIndex = allFlattenedDisclosures.findIndex(d => d.id === (activeSubId || allFlattenedDisclosures[0]?.id));
  const isLastDisclosure = currentIndex === allFlattenedDisclosures.length - 1;

  const progressPercentage = allFlattenedDisclosures.length > 0 
    ? Math.round(((currentIndex) / allFlattenedDisclosures.length) * 100) 
    : 0;

  const handleNext = async () => {
    setIsSaving(true);
    try {
      const relatedAnswers = Object.entries(answers)
        .filter(([key]) => key.startsWith(activeSubId + "_"))
        .map(([_, value]) => value)
        .filter(val => val && val.trim() !== "");

      const combinedAnswer = relatedAnswers.join("\n\n");

      // 🔥 Added response checking so it doesn't fail silently
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/reports/${id}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          disclosureId: activeSubId,
          answer: combinedAnswer,
          isCompleted: true
        })
      });

      if (!res.ok) {
        throw new Error("Failed to save to database");
      }

    } catch (err) {
      console.error("Auto-save failed", err);
      alert("Failed to save your answer! Please check your connection.");
      setIsSaving(false);
      return; // Stop the function so it doesn't move to the next page without saving
    } finally {
      setIsSaving(false);
    }

    if (isLastDisclosure) {
      navigate(`/app/report/${id}/design`);
    } else {
      const nextDisclosure = allFlattenedDisclosures[currentIndex + 1];
      if (nextDisclosure) {
        setActiveSubId(nextDisclosure.id);
        setTimeout(() => {
          const scrollArea = document.getElementById('scrollable-main');
          if (scrollArea) scrollArea.scrollTo({ top: 0, behavior: 'smooth' });
        }, 10);
      }
    }
  };

  const handleInputChange = (id, val) => setAnswers({ ...answers, [id]: val });

  const renderSidebarTimeline = (title, groups, category) => {
    const relevantGroups = groups.filter(g => 
      g.disclosures.some(d => {
        if (currentFramework === 'sasb') {
          const selArr = Array.isArray(selections) ? selections : [];
          return selArr.some(s => d.id.startsWith(s.split(' ')[0]));
        }
        return selections[category]?.includes(d.id);
      })
    );

    if (relevantGroups.length === 0) return null;

    return (
      <div className="mb-10">
        <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4 px-2">{title}</h4>
        <div className="relative border-l-2 border-slate-100 ml-4 space-y-8">
          {relevantGroups.map((group) => {
            const selectedInGroup = group.disclosures.filter(d => {
              if (currentFramework === 'sasb') {
                const selArr = Array.isArray(selections) ? selections : [];
                return selArr.some(s => d.id.startsWith(s.split(' ')[0]));
              }
              return selections[category]?.includes(d.id);
            });

            const groupCode = currentFramework === 'sasb' ? group.name.split(' ')[0] : group.name.split(' ')[0];
            const groupTitle = group.name.replace(groupCode, '').trim();

            return (
              <div key={group.name} className="relative">
                <div className="absolute -left-[9px] top-1 h-4 w-4 rounded-full bg-white border-2 border-slate-200"></div>
                <div className="pl-6 mb-3">
                  <span className="text-xs font-bold text-slate-800">{groupCode}</span>
                  <p className="text-sm font-semibold text-slate-500 leading-tight mt-0.5">{groupTitle}</p>
                </div>

                <div className="space-y-1.5 pl-4">
                  {selectedInGroup.map(d => {
                    const isActive = activeSubId === d.id;
                    const hasAnswer = d.questions.some((_, idx) => (answers[`${d.id}_${idx}`] || "").trim().length > 0);

                    return (
                      <button
                        key={d.id}
                        onClick={() => setActiveSubId(d.id)}
                        className={cn(
                          "w-full flex items-center gap-3 p-2.5 rounded-xl transition-all text-left",
                          isActive 
                            ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" 
                            : "hover:bg-slate-100 text-slate-600"
                        )}
                      >
                        {hasAnswer && !isActive ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        ) : isActive ? (
                          <ChevronRight className="h-4 w-4 text-white shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-300 shrink-0" />
                        )}
                        <div className="flex flex-col truncate">
                          <span className={cn("text-[10px] font-bold uppercase", isActive ? "text-blue-200" : "text-slate-400")}>
                            {d.id}
                          </span>
                          <span className={cn("text-sm font-semibold truncate", isActive ? "text-white" : "text-slate-700")}>
                            {d.title}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (isFetching) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      <div className="h-1.5 w-full bg-slate-200 fixed top-0 left-0 z-50">
        <div 
          className="h-full bg-blue-600 transition-all duration-500 ease-out" 
          style={{ width: `${progressPercentage}%` }}
        ></div>
      </div>

      <ReportWorkflowHeader currentStep={1} />
      
      <div className="flex flex-1 overflow-hidden mt-1.5">
        
        <aside className="w-[320px] bg-white border-r border-slate-200 flex flex-col shrink-0 z-10 shadow-sm">
          <div className="p-6 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
            <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
              <LayoutList className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Report Contents</h2>
              <p className="text-xs text-slate-500 font-medium">{allFlattenedDisclosures.length} Metrics Selected</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-slate-200">
            {currentFramework === 'sasb' ? (
              renderSidebarTimeline("SASB Standards", DATABASE.sasb, 'sasb')
            ) : (
              <>
                {renderSidebarTimeline("Universal Standards", DATABASE.universal, 'universal')}
                {renderSidebarTimeline("Topic Standards", DATABASE.topic, 'topic')}
              </>
            )}
          </div>
        </aside>

        <main id="scrollable-main" className="flex-1 overflow-y-auto bg-[#F8FAFC] scroll-smooth relative">
          <div className="max-w-4xl mx-auto py-12 px-6 lg:px-12 pb-32">
            
            {currentDisclosure ? (
              <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                
                <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/40 border border-slate-200 overflow-hidden">
                  
                  <div className="px-8 sm:px-12 pt-12 pb-8 border-b border-slate-100 bg-slate-50/30">
                    <div className="inline-flex items-center gap-2 px-3 py-1 mb-5 rounded-md bg-blue-50 border border-blue-100 text-blue-700 text-xs font-bold uppercase tracking-widest">
                      <FileText className="h-3.5 w-3.5" /> Metric {currentDisclosure.id}
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
                      {currentDisclosure.title}
                    </h1>
                  </div>

                  <div className="px-8 sm:px-12 py-6 bg-amber-50/50 border-b border-slate-100">
                    <div className="flex gap-4">
                      <BookOpen className="h-6 w-6 text-amber-600 shrink-0 mt-1" />
                      <div>
                        <h4 className="text-sm font-bold text-amber-800 uppercase tracking-wider mb-2">
                          Official {currentFramework === 'sasb' ? 'SASB' : 'GRI'} Guidance
                        </h4>
                        <p className="text-[15px] text-amber-900/80 leading-relaxed whitespace-pre-wrap">
                          {currentDisclosure.guidance || "No specific reporting guidance provided for this disclosure. Please refer to standard framework practices."}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="px-8 sm:px-12 py-10 space-y-10">
                    {currentDisclosure.questions.map((q, idx) => {
                      const [qId, ...qTitleArr] = q.split(':');
                      const qTitle = qTitleArr.join(':').trim();
                      const answerKey = `${activeSubId}_${idx}`;
                      const currentAnswer = answers[answerKey] || "";
                      const hasAnswer = currentAnswer.trim().length > 0;

                      return (
                        <div key={idx} className="group relative">
                          <div className={cn(
                            "absolute -left-6 top-1 transition-all duration-300",
                            hasAnswer ? "opacity-100 scale-100" : "opacity-0 scale-50"
                          )}>
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          </div>
                          
                          <div className="mb-3">
                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                              Requirement {qId}
                            </span>
                            <label className="text-lg font-bold text-slate-800 leading-snug cursor-pointer" htmlFor={answerKey}>
                              {qTitle || qId}
                            </label>
                          </div>
                          
                          <Textarea 
                            id={answerKey}
                            className="w-full border-0 bg-slate-50 focus-visible:bg-white rounded-xl p-5 min-h-[160px] text-slate-700 text-base leading-relaxed resize-y focus-visible:ring-2 focus-visible:ring-blue-600 shadow-inner transition-all"
                            placeholder="Draft your response here..."
                            value={currentAnswer}
                            onChange={(e) => handleInputChange(answerKey, e.target.value)}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="px-8 sm:px-12 py-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
                      <Save className="h-4 w-4" /> Auto-saving enabled
                    </p>
                    <Button 
                      onClick={handleNext} 
                      disabled={isSaving}
                      className={cn(
                        "h-12 px-8 rounded-xl text-base font-bold shadow-md transition-all group",
                        isLastDisclosure 
                        ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20" 
                        : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20"
                      )}
                    >
                      {isSaving ? "Saving Progress..." : isLastDisclosure ? "Finish & Review" : "Save & Continue"}
                      {!isSaving && <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />}
                    </Button>
                  </div>

                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center mt-32">
                <div className="w-20 h-20 bg-white border border-slate-200 rounded-full flex items-center justify-center mb-6 shadow-sm">
                  <FileText className="h-10 w-10 text-slate-300" />
                </div>
                <h3 className="text-2xl font-bold text-slate-800">Workspace Ready</h3>
                <p className="text-slate-500 mt-2 max-w-sm text-lg">Select an item from the left timeline to begin drafting your disclosures.</p>
              </div>
            )}
          </div>
        </main>
      </div>

    </div>
  );
};

export default DataEntryPage;