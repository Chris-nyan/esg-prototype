/* eslint-disable no-irregular-whitespace */
/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Import UI components
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, GripVertical, X, Info, Pencil, ChevronsUpDown, Check, Sparkles, Target } from 'lucide-react';
import { cn } from "@/lib/utils";
import topicsData from "../data/materialityTopics.json";
import { useTranslate } from "@/hooks/useTranslate";
import { useAiUsage } from "@/context/AiUsageContext"; // Import the hook

function SelectedTopicItem({ id, title, index, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={cn(
        "flex items-center p-3.5 rounded-xl border mb-3 group transition-colors",
        isDragging 
          ? "shadow-lg shadow-blue-900/5 ring-1 ring-blue-500 z-10 opacity-90 bg-white dark:bg-slate-800 border-blue-500" 
          : "shadow-sm bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-500"
      )}
    >
      <div {...attributes} {...listeners} className="cursor-grab p-1.5 mr-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
        <GripVertical className="h-5 w-5" />
      </div>
      <span className="flex items-center justify-center h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-900 text-xs font-bold text-slate-500 dark:text-slate-400 mr-4 shrink-0 transition-colors">
        {index + 1}
      </span>
      <span className="flex-grow text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors">{title}</span>
      <button 
        onClick={() => onRemove(id)} 
        className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

const MaterialityAssessmentPage = () => {
  const navigate = useNavigate();
  const [industries, setIndustries] = useState([]);
  const [selectedIndustries, setSelectedIndustries] = useState([]);
  const [selectedFramework, setSelectedFramework] = useState('all');
  const [availableTopics, setAvailableTopics] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isCreatingSurvey, setIsCreatingSurvey] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [dbTopics, setDbTopics] = useState([]);
  const [aiTopics, setAiTopics] = useState([]);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  
  // Search Query State
  const [searchQuery, setSearchQuery] = useState('');

  // 🔥 AI Quota State
  const [aiQuota, setAiQuota] = useState({ aiUsageCount: 0, aiUsageLimit: 20 });

  // 🔥 Fetch quota on load
  useEffect(() => {
    const fetchQuota = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/billing/status`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAiQuota(res.data);
      } catch (err) { console.error(err); }
    };
    fetchQuota();
  }, []);
  
  const t = useTranslate();

  const categoryCounts = useMemo(() => {
    return selectedTopics.reduce((acc, topic) => {
      if (topic.category) {
        acc[topic.category] = (acc[topic.category] || 0) + 1;
      }
      return acc;
    }, {});
  }, [selectedTopics]);

  const groupedAiTopics = useMemo(() => {
    return aiTopics.reduce((acc, topic) => {
      if (!acc[topic.category]) acc[topic.category] = [];
      acc[topic.category].push(topic);
      return acc;
    }, {});
  }, [aiTopics]);

  const groupedTopics = useMemo(() => {
    return dbTopics.reduce((acc, topic) => {
      const category = topic.category || "Uncategorized";
      if (!acc[category]) acc[category] = [];
      acc[category].push(topic);
      return acc;
    }, {});
  }, [dbTopics]); 

  const getBadgeStyle = (category) => {
    switch (category?.toLowerCase()) {
      case 'environmental': return "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50";
      case 'governance': return "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/50";
      case 'labour': return "bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/50";
      case 'economic': return "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50";
      case 'social': return "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50";
      default: return "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";
    }
  };

  const getBulletStyle = (category) => {
    switch (category?.toLowerCase()) {
      case 'environmental': return "bg-emerald-500 dark:bg-emerald-400";
      case 'governance': return "bg-indigo-500 dark:bg-indigo-400";
      case 'labour': return "bg-rose-500 dark:bg-rose-400";
      case 'economic': return "bg-blue-500 dark:bg-blue-400";
      case 'social': return "bg-amber-500 dark:bg-amber-400";
      default: return "bg-slate-400 dark:bg-slate-500";
    }
  };

  useEffect(() => {
    const uniqueIndustries = [...new Set(topicsData.map(topic => topic.industry))];
    const formattedIndustries = uniqueIndustries.map((name, index) => ({
      id: index + 1,
      name: name
    }));
    setIndustries(formattedIndustries);
    const topicsWithIds = topicsData.map((topic, index) => ({
      ...topic,
      id: `db-${index}`
    }));
    setDbTopics(topicsWithIds);
  }, []);

  useEffect(() => {
    const filtered = topicsData.map((t, i) => ({...t, id: `db-${i}`})).filter((topic) => {
      const industryMatch =
        selectedIndustries.length === 0 ||
        selectedIndustries.some(i => i.name.toLowerCase() === topic.industry?.toLowerCase());
      
      const frameworkMatch =
        selectedFramework === "all" ||
        topic.framework?.toLowerCase() === selectedFramework;
        
      const searchMatch = searchQuery.trim() === '' || 
        topic.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        topic.category?.toLowerCase().includes(searchQuery.toLowerCase());

      return industryMatch && frameworkMatch && searchMatch;
    });

    const newAvailable = filtered.filter(
      topic => !selectedTopics.some(st => st.id === topic.id)
    );
    setDbTopics(newAvailable);
  }, [selectedIndustries, selectedFramework, selectedTopics, searchQuery]);

  const handleAiSuggest = async () => {
    if (selectedIndustries.length === 0) return alert(t("materiality.alerts.select_industry"));
    setIsAiLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/surveys/get-ai-suggestions`,
        {
          industryNames: selectedIndustries.map(i => i.name),
          framework: selectedFramework
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const aiTopics = response.data.map((item, index) => ({
        id: item.id || `ai-${index}`,
        title: item.title,
        category: item.category,
        gri_standards: item.gri_standards || [],
        isAiGenerated: true
      }));
      setAiTopics(aiTopics);
      setIsAiModalOpen(true);

      // 🔥 HERE IS EXACTLY WHERE IT GOES 🔥
      // UPDATE QUOTA AND NAV BAR INSTANTLY
      const newCount = aiQuota.aiUsageCount + 1;
      setAiQuota(prev => ({ ...prev, aiUsageCount: newCount })); // Updates local page
      
      // Send the new count directly to the Nav Bar!
      window.dispatchEvent(new CustomEvent('ai-usage-updated', { 
        detail: { newCount: newCount } 
      }));
      // 🔥 END OF UPDATE 🔥

    } catch (error) {
      // HANDLE 403 QUOTA EXCEEDED ERROR
      if (error.response?.status === 403) {
        alert(error.response.data.message);
      } else {
        alert(t("materiality.alerts.ai_failed"));
      }
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAddTopic = (topicToAdd) => {
    setSelectedTopics(prev => [...prev, topicToAdd]);
    setDbTopics(prev => prev.filter(t => t.id !== topicToAdd.id));
    setAiTopics(prev => prev.filter(t => t.id !== topicToAdd.id));
  };

  const handleRemoveTopic = (topicId) => {
    const topicToRemove = selectedTopics.find(t => t.id === topicId);
    setSelectedTopics(prev => prev.filter(t => t.id !== topicId));
    if (topicToRemove?.isAiGenerated) {
      setAiTopics(prev => [topicToRemove, ...prev]);
    } else {
      setDbTopics(prev => [topicToRemove, ...prev]);
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setSelectedTopics((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const toggleIndustry = (industry) => {
    setSelectedIndustries((currentSelected) =>
      currentSelected.some(i => i.id === industry.id)
        ? currentSelected.filter((i) => i.id !== industry.id)
        : [...currentSelected, industry]
    );
  };

  const handleCreateSurvey = async () => {
    if (selectedTopics.length === 0 || selectedIndustries.length === 0) {
      alert(t("materiality.alerts.select_required"));
      return;
    }
    setIsCreatingSurvey(true);
    try {
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys`, {
        selectedTopics: selectedTopics,
        industryId: selectedIndustries[0].id,
        industryName: selectedIndustries[0].name,
        framework: selectedFramework
      });
      navigate(`/app/create-survey/${response.data.id}`);
    } catch (error) {
      alert(t("materiality.alerts.create_failed"));
    } finally {
      setIsCreatingSurvey(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 lg:p-8 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 font-sans transition-colors duration-300 text-left">
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          {t("materiality.title")}
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2">
          {t("materiality.subtitle")}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
        {/* Left Column: Available Topics */}
        <div className="xl:col-span-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 shadow-sm flex flex-col transition-colors">
          
          <div className="flex items-center justify-between mb-5">
            <h2 className="dark:text-slate-100 font-semibold">{t("materiality.recommendations")}</h2>
            
            {/* 🔥 UPDATED AI BUTTON & QUOTA BADGE */}
            <div className="flex items-center gap-3">
              {/* <span className={cn("text-xs font-bold uppercase tracking-wider", aiQuota.aiUsageCount >= aiQuota.aiUsageLimit ? "text-red-500" : "text-slate-400 dark:text-slate-500")}>
                {aiQuota.aiUsageCount} / {aiQuota.aiUsageLimit}
              </span> */}
              <Button 
                variant="outline" 
                size="sm" 
                className="border-blue-200 dark:border-blue-800/50 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40 hover:border-blue-300 dark:hover:border-blue-700 transition-all font-semibold"
                onClick={handleAiSuggest}
                disabled={isAiLoading || selectedIndustries.length === 0 || aiQuota.aiUsageCount >= aiQuota.aiUsageLimit}
              >
                <Sparkles className="h-4 w-4 mr-2" />
                {isAiLoading ? t("materiality.thinking") : t("materiality.ai_suggest")}
              </Button>
            </div>
          </div>
          
          <div className="space-y-4 mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <Input 
                placeholder={t("materiality.search_topics")} 
                value={searchQuery} 
                onChange={(e) => setSearchQuery(e.target.value)} 
                className="pl-9 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-200 focus-visible:ring-blue-600 transition-all" 
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 transition-all">
                    <span className="truncate">
                      {selectedIndustries.length > 0 ? selectedIndustries.map(i => i.name).join(', ') : t("materiality.select_industries")}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0 z-50 bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-800 rounded-xl">
                  <Command className="dark:bg-slate-900">
                    <CommandInput placeholder={t("materiality.search_industries")} className="dark:text-slate-200" />
                    <CommandList>
                      <CommandEmpty className="dark:text-slate-400 py-6 text-center text-sm">{t("materiality.no_industry_found")}</CommandEmpty>
                      <CommandGroup>
                        {industries.map((industry) => (
                          <CommandItem key={industry.id} onSelect={() => toggleIndustry(industry)} className="cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800">
                            <Check className={cn("mr-2 h-4 w-4 text-blue-600 dark:text-blue-400", selectedIndustries.some(i => i.id === industry.id) ? "opacity-100" : "opacity-0")} />
                            <span>{industry.name}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              <Select onValueChange={setSelectedFramework} defaultValue="all">
                <SelectTrigger className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-all focus:ring-blue-600">
                  <SelectValue placeholder="Frameworks" />
                </SelectTrigger>
                <SelectContent className="z-50 bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-800 rounded-xl">
                  <SelectItem value="all" className="dark:text-slate-200 dark:focus:bg-slate-800">{t("materiality.frameworks.all")}</SelectItem>
                  <SelectItem value="gri" className="dark:text-slate-200 dark:focus:bg-slate-800">{t("materiality.frameworks.gri")}</SelectItem>
                  <SelectItem value="sasb" className="dark:text-slate-200 dark:focus:bg-slate-800">{t("materiality.frameworks.sasb")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Topics List */}
          <div className="flex-1 overflow-y-auto pr-2 space-y-6 min-h-[400px] max-h-[600px] scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
            {Object.keys(groupedTopics).length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 text-sm py-10">
                <Search className="h-8 w-8 mb-3 opacity-20" />
                No topics found matching "{searchQuery}"
              </div>
            ) : (
              ["Environmental", "Social", "Governance", "Economic", "Labour"].map(category => (
                groupedTopics[category] && groupedTopics[category].length > 0 && (
                  <div key={category}>
                    <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {category}
                      </h4>
                      <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border", getBadgeStyle(category))}>
                        {groupedTopics[category].length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {groupedTopics[category].map(topic => (
                        <div 
                          key={topic.id} 
                          className={cn(
                            "group flex items-center justify-between p-3 rounded-xl border transition-all hover:shadow-sm",
                            topic.isAiGenerated 
                              ? "bg-blue-50/30 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/50 hover:border-blue-300 dark:hover:border-blue-700" 
                              : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                          )}
                        >
                          <div className="flex items-start overflow-hidden pr-3">
                            <span className={cn("h-2.5 w-2.5 rounded-full mt-1.5 mr-3 shrink-0", getBulletStyle(topic.category))}></span>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-tight">{topic.title}</span>
                              {topic.isAiGenerated && (
                                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                                  <Sparkles className="h-3 w-3" /> {t("materiality.ai_suggestion_badge")}
                                </span>
                              )}
                            </div>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleAddTopic(topic)}
                            className="h-8 w-8 shrink-0 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-full opacity-0 group-hover:opacity-100 transition-all focus:opacity-100"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              ))
            )}
          </div>
        </div>

        {/* Right Column: Selected Topics */}
        <div className="xl:col-span-3 border border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-slate-50 dark:bg-slate-900/50 flex flex-col shadow-inner transition-colors">
          <div className="flex justify-between items-start mb-6 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t("materiality.company_name")}</h2>
              <p className="text-slate-500 dark:text-slate-400 font-medium">{t("materiality.assessment_year")}</p>
              
              <div className="flex flex-wrap gap-2 mt-4">
                {Object.entries(categoryCounts).map(([category, count]) => (
                  <span key={category} className={cn("px-2.5 py-1 rounded-md text-xs font-semibold border", getBadgeStyle(category))}>
                    {category}: {count}
                  </span>
                ))}
                {Object.keys(categoryCounts).length === 0 && (
                  <span className="text-xs text-slate-400 dark:text-slate-500 italic">{t("materiality.no_topics_selected")}</span>
                )}
              </div>
            </div>
            <Button variant="ghost" size="icon" className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 rounded-lg transition-all">
              <Pencil className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              {t("materiality.selected_topics")}
              <Info className="h-4 w-4 text-slate-400 dark:text-slate-500" />
            </h3>
            <span className="text-sm text-slate-500 dark:text-slate-400">{selectedTopics.length} total</span>
          </div>

          <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={selectedTopics} strategy={verticalListSortingStrategy}>
              <div className="flex-1 overflow-y-auto min-h-[300px] max-h-[500px] pr-2 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-600 scrollbar-track-transparent">
                {selectedTopics.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 bg-slate-50/50 dark:bg-slate-800/20">
                    <Target className="h-12 w-12 mb-3 text-slate-300 dark:text-slate-600" />
                    <p className="font-medium text-slate-500 dark:text-slate-400">{t("materiality.empty_state.title")}</p>
                    <p className="text-sm mt-1 text-center">{t("materiality.empty_state.description")}</p>
                  </div>
                ) : (
                  selectedTopics.map((topic, index) => (
                    <SelectedTopicItem key={topic.id} id={topic.id} title={topic.title} index={index} onRemove={handleRemoveTopic} />
                  ))
                )}
              </div>
            </SortableContext>
          </DndContext>

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <Button 
              onClick={() => navigate(`/app/surveys`)} 
              variant="outline"
              className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 font-semibold"
            >
              {t("materiality.buttons.cancel")}
            </Button>
            <Button 
              onClick={handleCreateSurvey} 
              disabled={isCreatingSurvey || selectedTopics.length === 0}
              className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white shadow-md shadow-blue-600/20 font-semibold transition-all"
            >
              {isCreatingSurvey ? t("materiality.buttons.creating")  : t("materiality.buttons.create")}
            </Button>
          </div>
        </div>
      </div>

      {/* AI Suggestion Modal */}
      {isAiModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
          <div className="bg-white dark:bg-slate-900 w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800">
            
            <div className="flex justify-between items-center p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400"><Sparkles className="h-5 w-5" /></div>
                <div className="text-left">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Expert ESG Advice</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Based on your industry, we recommend looking for these topics in the main list.</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800" onClick={() => setIsAiModalOpen(false)}><X className="h-5 w-5" /></Button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-6 bg-slate-50/30 dark:bg-slate-950/50 text-left">
              {["Environmental", "Social", "Governance", "Economic", "Labour"].map(cat => {
                const topics = aiTopics.filter(t => t.category === cat);
                if (topics.length === 0) return null;
                return (
                  <div key={cat} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
                    <h3 className="font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-2 mb-3 text-sm uppercase">{cat}</h3>
                    <div className="space-y-4">
                      {topics.map(topic => (
                        <div key={topic.id} className="border-l-4 border-blue-500 dark:border-blue-400 pl-4 py-1">
                          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{topic.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 italic">
                            <Info className="inline h-3 w-3 mr-1 text-blue-400 dark:text-blue-500" />
                            Evidence required: {topic.cheatSheet}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end p-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <Button onClick={() => setIsAiModalOpen(false)} className="bg-slate-900 dark:bg-blue-600 text-white dark:hover:bg-blue-700 font-bold px-8">Done Reviewing</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaterialityAssessmentPage;