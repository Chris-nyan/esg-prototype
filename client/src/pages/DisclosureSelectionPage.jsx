/* eslint-disable no-unused-vars */
import React, { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReportWorkflowHeader from "@/components/ui/ReportWorkflowHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle2, 
  Circle, 
  ListChecks, 
  CheckSquare, 
  Square,
  Globe2,
  BookOpen,
  Leaf,
  Users,
  Briefcase,
  Shield,
  Lightbulb
} from 'lucide-react';
import { cn } from "@/lib/utils";

// Assuming these are available in your project
import universalRaw from "../data/universal.json";
import topicRaw from "../data/topic.json";
import sasbRaw from "../data/sasbTopics.json";

// Helper to map SASB Industries to specific colors and icons
const getIndustryTheme = (industryName) => {
  const name = industryName.toLowerCase();
  if (name.includes("environment")) return { color: "emerald", icon: Leaf };
  if (name.includes("social")) return { color: "amber", icon: Globe2 };
  if (name.includes("human")) return { color: "blue", icon: Users };
  if (name.includes("business") || name.includes("innovation")) return { color: "purple", icon: Lightbulb };
  if (name.includes("leadership") || name.includes("governance")) return { color: "slate", icon: Shield };
  return { color: "indigo", icon: Briefcase };
};

const DisclosureSelection = () => {
  const navigate = useNavigate();
  const { id, framework } = useParams();

  const currentFramework = framework?.toLowerCase();

  // ===============================
  //  BUILD GROUPS
  // ===============================
  const availableGroups = useMemo(() => {
    // GRI GROUPING
    const getGRIGroups = (data) => {
      if (!data || !Array.isArray(data)) return [];
      const groups = [];
      const seen = new Set();

      data.forEach(row => {
        const groupTitle = row["Group (New)"] || row["Group"] || row["group"] || row["Group_New"];

        if (groupTitle && !seen.has(groupTitle)) {
          seen.add(groupTitle);
          const children = data
            .filter(r => (r["Group (New)"] || r["Group"] || r["group"] || r["Group_New"]) === groupTitle)
            .map(r => r.id)
            .filter(id => id);

          groups.push({
            id: groupTitle,
            text: groupTitle,
            childIds: [...new Set(children)]
          });
        }
      });
      return groups;
    };

    // SASB GROUPING
    const getSASBGroups = () => {
      if (!sasbRaw || !Array.isArray(sasbRaw)) return [];
      const map = {};

      sasbRaw.forEach(row => {
        const industry = row.industry || "Other";
        const topic = row.topic;
        if (!map[industry]) map[industry] = new Set();
        if (topic) map[industry].add(topic);
      });

      return Object.keys(map).map(industry => ({
        id: industry,
        text: industry,
        childIds: Array.from(map[industry]) // Array of raw topic strings
      }));
    };

    if (currentFramework === "sasb") {
      return { type: "sasb", groups: getSASBGroups() };
    }

    return {
      type: "gri",
      universal: getGRIGroups(universalRaw),
      topic: getGRIGroups(topicRaw)
    };
  }, [currentFramework]);

  // ===============================
  //  STATE
  // ===============================
  const [selectedDisclosures, setSelectedDisclosures] = useState(() => {
    if (currentFramework === "sasb") return []; // Array of strings for SASB
    return { universal: [], topic: [], custom: [] };
  });

  // ===============================
  //  HELPERS & ACTIONS
  // ===============================
  
  // Toggles an entire GRI group
  const handleToggleGRIGroup = (category, group) => {
    const childIds = group.childIds;
    const allSelected = group.childIds.every(id => selectedDisclosures[category].includes(id));

    setSelectedDisclosures(prev => {
      let updated;
      if (allSelected) {
        updated = prev[category].filter(id => !childIds.includes(id));
      } else {
        updated = [...new Set([...prev[category], ...childIds])];
      }
      return { ...prev, [category]: updated };
    });
  };

  // Toggles an individual SASB topic
  const handleToggleSASBTopic = (topicString) => {
    setSelectedDisclosures(prev => {
      if (prev.includes(topicString)) {
        return prev.filter(item => item !== topicString);
      } else {
        return [...prev, topicString];
      }
    });
  };

  const handleSelectAll = () => {
    if (currentFramework === "sasb") {
      setSelectedDisclosures(availableGroups.groups?.flatMap(g => g.childIds) || []);
    } else {
      setSelectedDisclosures({
        universal: availableGroups.universal?.flatMap(g => g.childIds) || [],
        topic: availableGroups.topic?.flatMap(g => g.childIds) || [],
        custom: []
      });
    }
  };

  const handleUnselectAll = () => {
    if (currentFramework === "sasb") {
      setSelectedDisclosures([]);
    } else {
      setSelectedDisclosures({ universal: [], topic: [], custom: [] });
    }
  };

  const handleContinue = () => {
    const totalSelected = currentFramework === "sasb" 
      ? selectedDisclosures.length 
      : selectedDisclosures.universal.length + selectedDisclosures.topic.length;
      
    if (totalSelected === 0) {
      if(!window.confirm("You haven't selected any disclosures. Are you sure you want to continue?")) {
        return;
      }
    }

    navigate(`/app/report/${id}/${framework}/setup/materiality`, {
      state: { selections: selectedDisclosures }
    });
  };

  const totalSelectedCount = currentFramework === "sasb" 
    ? selectedDisclosures.length 
    : selectedDisclosures.universal.length + selectedDisclosures.topic.length;

  // Parses "CG-BF-130a (Energy Management)" -> { code: "CG-BF-130a", title: "Energy Management" }
  const parseSASBTopic = (rawString) => {
    const parts = rawString.split(' ');
    const code = parts[0];
    const title = parts.slice(1).join(' ').replace(/^\(|\)$/g, ''); // Removes surrounding parentheses
    return { code, title: title || rawString };
  };

  // ===============================
  //  UI COMPONENTS
  // ===============================
  
  // GRI Selection Item Component
  const GRISelectionItem = ({ group, category }) => {
    const selected = group.childIds.every(id => selectedDisclosures[category].includes(id));
    return (
      <div 
        onClick={() => handleToggleGRIGroup(category, group)}
        className={cn(
          "group flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all duration-200 border-2",
          selected 
            ? "bg-blue-50/50 border-blue-600 shadow-sm" 
            : "bg-white border-slate-200 hover:border-blue-300 hover:shadow-md"
        )}
      >
        <span className={cn(
          "font-semibold text-sm transition-colors",
          selected ? "text-blue-900" : "text-slate-700 group-hover:text-blue-700"
        )}>
          {group.text}
        </span>
        <div className={cn(
          "flex items-center justify-center shrink-0 transition-colors",
          selected ? "text-blue-600" : "text-slate-300 group-hover:text-blue-400"
        )}>
          {selected ? <CheckCircle2 className="h-6 w-6" /> : <Circle className="h-6 w-6" />}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-24 selection:bg-blue-100 selection:text-blue-900">
      
      <ReportWorkflowHeader currentStep={1} />

      <main className="max-w-6xl mx-auto px-6 py-8">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-widest border border-blue-200">
              <ListChecks className="h-3.5 w-3.5" />
              Step 2
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Select {currentFramework === "sasb" ? "SASB Disclosures" : "Disclosures"}
            </h1>
            <p className="text-slate-500 mt-2 max-w-2xl text-lg">
              {currentFramework === "sasb" 
                ? "All disclosures relevant to your materiality profile have been organized below. You can make changes or add topics from different industries."
                : "Choose the specific topics and standards you wish to include in this report."}
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-3 bg-white p-2 rounded-xl border border-slate-200 shadow-sm shrink-0">
            <Button variant="ghost" size="sm" onClick={handleSelectAll} className="text-slate-600 hover:text-blue-700 font-semibold rounded-lg">
              <CheckSquare className="h-4 w-4 mr-2" /> Select All
            </Button>
            <div className="w-px h-6 bg-slate-200"></div>
            <Button variant="ghost" size="sm" onClick={handleUnselectAll} className="text-slate-600 hover:text-slate-900 font-semibold rounded-lg">
              <Square className="h-4 w-4 mr-2" /> Clear All
            </Button>
          </div>
        </div>

        {/* ================= SASB VIEW ================= */}
        {currentFramework === "sasb" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {availableGroups.groups?.length === 0 ? (
              <div className="col-span-full text-center py-16 text-slate-400 font-medium bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                No SASB data found for your industry selection.
              </div>
            ) : (
              availableGroups.groups.map(group => {
                const theme = getIndustryTheme(group.text);
                const Icon = theme.icon;

                // Create dynamic color classes based on the theme mapping
                const borderTopColor = `border-t-${theme.color}-500`;
                const headerBgColor = `bg-${theme.color}-50/50`;
                const headerTextColor = `text-${theme.color}-700`;

                return (
                  <Card key={group.id} className={`border-t-4 ${borderTopColor} shadow-sm rounded-xl bg-white overflow-hidden`}>
                    
                    {/* Industry Header */}
                    <div className={cn("p-4 flex items-center gap-2 border-b border-slate-100", headerBgColor)}>
                      <Icon className={cn("h-5 w-5", headerTextColor)} />
                      <h2 className={cn("font-bold text-lg", headerTextColor)}>{group.text}</h2>
                    </div>

                    {/* Topic List */}
                    <div className="p-2 space-y-1">
                      {group.childIds.map(topicString => {
                        const { code, title } = parseSASBTopic(topicString);
                        const isSelected = selectedDisclosures.includes(topicString);

                        return (
                          <div 
                            key={topicString}
                            onClick={() => handleToggleSASBTopic(topicString)}
                            className={cn(
                              "flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all",
                              isSelected ? "bg-slate-50/80" : "hover:bg-slate-50"
                            )}
                          >
                            {/* Checkbox (Replicating the exact screenshot look) */}
                            <div className="shrink-0 pt-0.5">
                              {isSelected ? (
                                <div className="h-5 w-5 rounded-md bg-emerald-500 border border-emerald-500 flex items-center justify-center shadow-sm">
                                  <CheckSquare className="h-3.5 w-3.5 text-white" />
                                </div>
                              ) : (
                                <div className="h-5 w-5 rounded-md bg-white border-2 border-slate-300"></div>
                              )}
                            </div>

                            {/* Badge */}
                            <span className={cn(
                              "px-2 py-0.5 rounded border text-xs font-mono font-bold whitespace-nowrap shrink-0",
                              isSelected 
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                                : "bg-slate-100 text-slate-500 border-slate-200"
                            )}>
                              {code}
                            </span>

                            {/* Topic Title */}
                            <span className={cn(
                              "text-sm font-medium leading-tight",
                              isSelected ? "text-slate-800" : "text-slate-600"
                            )}>
                              {title}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        )}

        {/* ================= GRI VIEW ================= */}
        {currentFramework !== "sasb" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Universal Standards Column */}
            <Card className="border-slate-200 shadow-sm rounded-2xl bg-white overflow-hidden">
              <div className="bg-blue-50/50 border-b border-blue-100 p-6 flex items-center gap-3">
                <div className="p-2.5 bg-blue-100 text-blue-700 rounded-lg">
                  <Globe2 className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-lg text-blue-900 font-bold">Universal Standards</CardTitle>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">Foundational reporting requirements</p>
                </div>
              </div>
              <CardContent className="p-6 space-y-3 bg-slate-50/30">
                {availableGroups.universal.map(group => (
                  <GRISelectionItem key={group.id} group={group} category="universal" />
                ))}
                {availableGroups.universal.length === 0 && (
                  <p className="text-slate-400 text-sm italic text-center py-4">No universal standards available.</p>
                )}
              </CardContent>
            </Card>

            {/* Topic Standards Column */}
            <Card className="border-slate-200 shadow-sm rounded-2xl bg-white overflow-hidden">
              <div className="bg-indigo-50/50 border-b border-indigo-100 p-6 flex items-center gap-3">
                <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-lg">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-lg text-indigo-900 font-bold">Topic Standards</CardTitle>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">Specific economic, environmental & social impacts</p>
                </div>
              </div>
              <CardContent className="p-6 space-y-3 bg-slate-50/30">
                {availableGroups.topic.map(group => (
                  <GRISelectionItem key={group.id} group={group} category="topic" />
                ))}
                {availableGroups.topic.length === 0 && (
                  <p className="text-slate-400 text-sm italic text-center py-4">No topic standards available.</p>
                )}
              </CardContent>
            </Card>

          </div>
        )}

      </main>

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 md:left-[280px] right-0 bg-white/90 backdrop-blur-md border-t border-slate-200 px-6 py-4 flex justify-between items-center z-40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl px-4 font-semibold"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>

        <div className="flex items-center gap-6">
          <div className="hidden sm:block text-sm font-semibold text-slate-500">
            <span className="text-blue-600 font-bold">{totalSelectedCount}</span> items selected
          </div>
          <Button
            onClick={handleContinue}
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 rounded-xl text-base font-bold shadow-lg shadow-blue-600/20 transition-all group"
          >
            Continue <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>

      </div>
    </div>
  );
};

export default DisclosureSelection;