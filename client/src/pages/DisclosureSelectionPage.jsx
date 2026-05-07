/* eslint-disable no-unused-vars */
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { useTranslate } from "@/hooks/useTranslate";
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { 
  ArrowLeft, ArrowRight, CheckCircle2, Circle, ListChecks, 
  CheckSquare, Square, Globe2, BookOpen, Leaf, Users, 
  Briefcase, Shield, Lightbulb, Loader2
} from 'lucide-react';
import { cn } from "@/lib/utils";

// Data Imports
import universalRaw from "../data/universal.json";
import topicRaw from "../data/new_topic.json"; 
import sasbRaw from "../data/newsasbTopics.json"; 

const getIndustryTheme = (industryName) => {
  const name = industryName?.toLowerCase() || "";
  if (name.includes("environment")) return { 
    icon: Leaf, border: "border-t-emerald-500 dark:border-t-emerald-400", bg: "bg-emerald-50/50 dark:bg-emerald-900/10", text: "text-emerald-700 dark:text-emerald-400" 
  };
  if (name.includes("social")) return { 
    icon: Globe2, border: "border-t-amber-500 dark:border-t-amber-400", bg: "bg-amber-50/50 dark:bg-amber-900/10", text: "text-amber-700 dark:text-amber-400" 
  };
  if (name.includes("human") || name.includes("employee")) return { 
    icon: Users, border: "border-t-blue-500 dark:border-t-blue-400", bg: "bg-blue-50/50 dark:bg-blue-900/10", text: "text-blue-700 dark:text-blue-400" 
  };
  if (name.includes("business") || name.includes("innovation")) return { 
    icon: Lightbulb, border: "border-t-purple-500 dark:border-t-purple-400", bg: "bg-purple-50/50 dark:bg-purple-900/10", text: "text-purple-700 dark:text-purple-400" 
  };
  if (name.includes("leadership") || name.includes("governance")) return { 
    icon: Shield, border: "border-t-slate-500 dark:border-t-slate-500", bg: "bg-slate-50/50 dark:bg-slate-800/30", text: "text-slate-700 dark:text-slate-300" 
  };
  return { 
    icon: Briefcase, border: "border-t-indigo-500 dark:border-t-indigo-400", bg: "bg-indigo-50/50 dark:bg-indigo-900/10", text: "text-indigo-700 dark:text-indigo-400" 
  };
};

const DisclosureSelection = () => {
  const t = useTranslate();
  const navigate = useNavigate();
  const { id, framework } = useParams();
  const currentFramework = framework?.toLowerCase();

  const [confirmedTopics, setConfirmedTopics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [selectedDisclosures, setSelectedDisclosures] = useState({ 
    universal: [], 
    topic: [], 
    sasb: [],
    custom: [] 
  });

  useEffect(() => {
    const fetchReportAndSurveyData = async () => {
      try {
        setIsLoading(true);
        const token = localStorage.getItem('token');
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/reports/${id}/full`, {
            headers: { Authorization: `Bearer ${token}` } // Always attach token!
        });
        const reportData = res.data;

        let dbTopics = [];
        if (reportData.survey && reportData.survey.topics) {
          dbTopics = reportData.survey.topics.map(t => t.topic?.title || t.title || t.name);
        } else if (reportData.topics) {
          dbTopics = reportData.topics.map(t => t.topic?.title || t.title || t.name);
        }
        
        setConfirmedTopics(dbTopics.filter(Boolean));
      } catch (error) {
        console.error("Failed to load report data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (id) fetchReportAndSurveyData();
  }, [id]);

  // 🔥 FIX 1: Make SmartMatch safer so it doesn't crash on undefined strings
  const isSmartMatch = (confirmedStr, jsonStr) => {
    if (!confirmedStr || !jsonStr) return false;
    const conf = String(confirmedStr).toLowerCase().trim();
    const json = String(jsonStr).toLowerCase().trim();
    if (json.includes(conf) || conf.includes(json)) return true;

    const stopWords = ['and', '&', 'in', 'of', 'the', 'for', 'management', 'impacts', 'practices', 'issues', 'capital'];
    const getKeywords = (str) => str.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !stopWords.includes(w));

    const confirmedWords = getKeywords(conf);
    const jsonWords = getKeywords(json);
    return confirmedWords.length > 0 && confirmedWords.some(w => jsonWords.includes(w));
  };

  const availableGroups = useMemo(() => {
    
    const getUniversalGroups = (data) => {
      if (!data || !Array.isArray(data)) return [];
      const groups = [];
      const seen = new Set();
      data.forEach(row => {
        const groupTitle = row.group;
        if (groupTitle && !seen.has(groupTitle)) {
          seen.add(groupTitle);
          const children = data.filter(r => r.group === groupTitle).map(r => r.id);
          groups.push({ id: groupTitle, text: groupTitle, childIds: [...new Set(children)] });
        }
      });
      return groups;
    };

    const getFilteredTopicGroups = (data) => {
      if (!data || !Array.isArray(data)) return [];
      
      let filteredData = data;

      // 🔥 FIX 2: If confirmedTopics is empty, show ALL topics so the user isn't stuck!
      if (confirmedTopics.length > 0) {
          filteredData = data.filter(row => {
            // 🔥 FIX 3: Check all possible title variations in the JSON
            const jsonTopic = row.topic || row.group || row.title || row.id || "";
            return confirmedTopics.some(confirmed => isSmartMatch(confirmed, jsonTopic));
          });
      }

      const groups = [];
      const seen = new Set();
      filteredData.forEach(row => {
        // 🔥 FIX 4: Group safely
        const groupTitle = row.group || row.id; 
        if (groupTitle && !seen.has(groupTitle)) {
          seen.add(groupTitle);
          const children = filteredData.filter(r => (r.group || r.id) === groupTitle).map(r => r.id);
          groups.push({ id: groupTitle, text: groupTitle, childIds: [...new Set(children)] });
        }
      });
      return groups;
    };

    const getFilteredSASBGroups = () => {
      if (!sasbRaw || !Array.isArray(sasbRaw)) return [];
      
      let filteredData = sasbRaw;

      // 🔥 FIX 5: Same empty-state fallback for SASB
      if (confirmedTopics.length > 0) {
          filteredData = sasbRaw.filter(row => {
            const jsonTopic = row.topicStandard || row.topic || row.title || "";
            return confirmedTopics.some(confirmed => isSmartMatch(confirmed, jsonTopic));
          });
      }

      const map = {};
      
      filteredData.forEach(row => {
        const sasbCategory = row.sasbIndustry || "Environment";
        const topicStandard = row.topicStandard || row.topic || "Unknown Standard";

        if (!map[sasbCategory]) map[sasbCategory] = {};
        
        if (!map[sasbCategory][topicStandard]) {
          map[sasbCategory][topicStandard] = {
            id: topicStandard,
            rawText: topicStandard
          };
        }
      });

      return Object.keys(map).map(category => ({
        id: category,
        text: category,
        items: Object.values(map[category]),
        childIds: Object.keys(map[category])
      }));
    };

    if (currentFramework === "sasb") {
      return { type: "sasb", groups: getFilteredSASBGroups() };
    }
    
    return { 
      type: "gri", 
      universal: getUniversalGroups(universalRaw), 
      topic: getFilteredTopicGroups(topicRaw) 
    };
  }, [currentFramework, confirmedTopics]);

  const handleToggleGRIGroup = (category, group) => {
    const childIds = group.childIds;
    const allSelected = childIds.every(id => (selectedDisclosures[category] || []).includes(id));
    setSelectedDisclosures(prev => {
      let updated = allSelected 
        ? prev[category].filter(id => !childIds.includes(id)) 
        : [...new Set([...(prev[category] || []), ...childIds])];
      return { ...prev, [category]: updated };
    });
  };

  const handleToggleSASBTopic = (topicId) => {
    setSelectedDisclosures(prev => {
      const sasbList = prev.sasb || [];
      const updated = sasbList.includes(topicId) 
        ? sasbList.filter(i => i !== topicId) 
        : [...sasbList, topicId];
      return { ...prev, sasb: updated };
    });
  };

  const handleSelectAll = () => {
    if (currentFramework === "sasb") {
      setSelectedDisclosures(prev => ({
        ...prev, 
        sasb: availableGroups.groups?.flatMap(g => g.childIds) || []
      }));
    } else {
      setSelectedDisclosures({
        universal: availableGroups.universal?.flatMap(g => g.childIds) || [],
        topic: availableGroups.topic?.flatMap(g => g.childIds) || [],
        sasb: [],
        custom: []
      });
    }
  };

  const handleUnselectAll = () => {
    setSelectedDisclosures({ universal: [], topic: [], sasb: [], custom: [] });
  };

  const handleContinue = () => {
    navigate(`/app/report/${id}/${framework}/setup/data-entry`, {
      state: { selections: selectedDisclosures }
    });
  };

  const totalSelectedCount = currentFramework === "sasb" 
    ? (selectedDisclosures.sasb?.length || 0)
    : ((selectedDisclosures.universal?.length || 0) + (selectedDisclosures.topic?.length || 0));

  const GRISelectionItem = ({ group, category }) => {
    const selected = group.childIds.every(id => (selectedDisclosures[category] || []).includes(id));
    return (
      <div onClick={() => handleToggleGRIGroup(category, group)} className={cn("group flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all duration-200 border-2 text-left", selected ? "bg-blue-50/50 dark:bg-blue-900/20 border-blue-600 dark:border-blue-500 shadow-sm" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-md")}>
        <span className={cn("font-semibold text-sm transition-colors", selected ? "text-blue-900 dark:text-blue-100" : "text-slate-700 dark:text-slate-300 group-hover:text-blue-700 dark:group-hover:text-blue-400")}>{group.text}</span>
        <div className={cn("flex items-center justify-center shrink-0 transition-colors", selected ? "text-blue-600 dark:text-blue-400" : "text-slate-300 dark:text-slate-600 group-hover:text-blue-400 dark:group-hover:text-blue-500")}>
          {selected ? <CheckCircle2 className="h-6 w-6" /> : <Circle className="h-6 w-6" />}
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600 dark:text-blue-400 mb-4" />
        <p className="text-slate-500 dark:text-slate-400 font-medium">Loading your confirmed material topics...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans pb-24 text-left transition-colors duration-300">
      <ReportWorkflowHeader currentStep={1} />
      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-bold uppercase tracking-widest border border-blue-200 dark:border-blue-800/50 transition-colors">
              <ListChecks className="h-3.5 w-3.5" /> STEP 2
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight transition-colors">Select Disclosures</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-2xl text-lg transition-colors">Include confirmed material topics in your ESG report.</p>
          </div>

          <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm shrink-0 transition-colors">
            <Button variant="ghost" size="sm" onClick={handleSelectAll} className="font-semibold rounded-lg text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"><CheckSquare className="h-4 w-4 mr-2" /> Select All</Button>
            <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 transition-colors"></div>
            <Button variant="ghost" size="sm" onClick={handleUnselectAll} className="font-semibold rounded-lg text-slate-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"><Square className="h-4 w-4 mr-2" /> Clear All</Button>
          </div>
        </div>

        {currentFramework === "sasb" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {availableGroups.groups?.length > 0 ? availableGroups.groups.map(group => {
                const theme = getIndustryTheme(group.text);
                const Icon = theme.icon;
                return (
                  <Card key={group.id} className={cn("border-t-4 shadow-sm rounded-xl bg-white dark:bg-slate-900 overflow-hidden text-left transition-colors", theme.border)}>
                    <div className={cn("p-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 transition-colors", theme.bg)}>
                      <Icon className={cn("h-5 w-5", theme.text)} />
                      <h2 className={cn("font-bold text-lg", theme.text)}>{group.text}</h2>
                    </div>
                    
                    <div className="p-2 space-y-1">
                      {group.items.map(item => {
                        const isSelected = (selectedDisclosures.sasb || []).includes(item.id);
                        
                        let badgeCode = item.rawText;
                        let titleText = "";
                        if (item.rawText.includes('(')) {
                            badgeCode = item.rawText.split('(')[0].trim();
                            titleText = item.rawText.substring(item.rawText.indexOf('(')).replace(/^\(|\)$/g, '').trim();
                        }

                        return (
                          <div key={item.id} onClick={() => handleToggleSASBTopic(item.id)} className={cn("flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all", isSelected ? "bg-slate-50/80 dark:bg-slate-800/80" : "hover:bg-slate-50 dark:hover:bg-slate-800/50")}>
                            
                            <div className="shrink-0 pt-0.5">
                              {isSelected ? (
                                <div className="h-5 w-5 rounded-md bg-emerald-500 dark:bg-emerald-600 border border-emerald-500 dark:border-emerald-600 flex items-center justify-center shadow-sm">
                                  <CheckSquare className="h-3.5 w-3.5 text-white" />
                                </div>
                              ) : (
                                <div className="h-5 w-5 rounded-md bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-600 transition-colors"></div>
                              )}
                            </div>

                            <span className={cn("px-2 py-0.5 rounded border text-xs font-mono font-bold whitespace-nowrap shrink-0 transition-colors", isSelected ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700")}>
                              {badgeCode}
                            </span>
                            <span className={cn("text-sm font-medium leading-tight transition-colors", isSelected ? "text-slate-800 dark:text-slate-200" : "text-slate-600 dark:text-slate-400")}>
                              {titleText}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              }) : (
                <div className="col-span-full py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 transition-colors">
                  <Shield className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-3 transition-colors" />
                  <p className="text-slate-500 dark:text-slate-400 font-medium transition-colors">No matching SASB topics found for your confirmed materiality assessment.</p>
                </div>
              )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
              <div className="bg-blue-50/50 dark:bg-blue-900/20 border-b border-blue-100 dark:border-blue-900/50 p-6 flex items-center gap-3 transition-colors"><Globe2 className="h-5 w-5 text-blue-700 dark:text-blue-400" /><CardTitle className="text-lg text-blue-900 dark:text-blue-300 font-bold transition-colors">Universal Standards</CardTitle></div>
              <CardContent className="p-6 space-y-3 bg-slate-50/30 dark:bg-slate-900/50 transition-colors">
                {availableGroups.universal.map(group => <GRISelectionItem key={group.id} group={group} category="universal" />)}
              </CardContent>
            </Card>

            <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
              <div className="bg-indigo-50/50 dark:bg-indigo-900/20 border-b border-indigo-100 dark:border-indigo-900/50 p-6 flex items-center gap-3 transition-colors"><BookOpen className="h-5 w-5 text-indigo-700 dark:text-indigo-400" /><CardTitle className="text-lg text-indigo-900 dark:text-indigo-300 font-bold transition-colors">Topic Standards</CardTitle></div>
              <CardContent className="p-6 space-y-3 bg-slate-50/30 dark:bg-slate-900/50 transition-colors">
                {availableGroups.topic.length > 0 ? (
                  availableGroups.topic.map(group => <GRISelectionItem key={group.id} group={group} category="topic" />)
                ) : (
                  <div className="py-12 text-center border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 transition-colors">
                    <Shield className="h-10 w-10 text-slate-200 dark:text-slate-700 mx-auto mb-3 transition-colors" />
                    <p className="text-slate-400 dark:text-slate-500 text-sm italic px-6 leading-relaxed transition-colors">No matching topics found. Ensure the topic names in your assessment exactly match the standards.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      <div className="fixed bottom-0 left-0 md:left-[280px] right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex justify-between items-center z-40 shadow-lg transition-colors duration-300">
        <Button variant="ghost" onClick={() => navigate(-1)} className="font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"><ArrowLeft className="h-4 w-4 mr-2" /> Back</Button>
        <div className="flex items-center gap-6">
          <div className="hidden sm:block text-sm font-semibold text-slate-500 dark:text-slate-400 transition-colors"><span className="text-blue-600 dark:text-blue-400 font-bold transition-colors">{totalSelectedCount}</span> items selected</div>
          <Button onClick={handleContinue} className="bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 text-white px-8 h-12 rounded-xl font-bold shadow-lg shadow-blue-600/20 transition-all">Next Step <ArrowRight className="ml-2 h-5 w-5" /></Button>
        </div>
      </div>
    </div>
  );
};

export default DisclosureSelection;