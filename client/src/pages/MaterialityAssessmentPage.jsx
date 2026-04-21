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

function SelectedTopicItem({ id, title, index, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={cn(
        "flex items-center bg-white p-3.5 rounded-xl border border-slate-200 mb-3 group hover:border-blue-300 transition-colors",
        isDragging ? "shadow-lg shadow-blue-900/5 ring-1 ring-blue-500 z-10 opacity-90" : "shadow-sm"
      )}
    >
      <div {...attributes} {...listeners} className="cursor-grab p-1.5 mr-2 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
        <GripVertical className="h-5 w-5" />
      </div>
      <span className="flex items-center justify-center h-6 w-6 rounded-full bg-slate-100 text-xs font-bold text-slate-500 mr-4 shrink-0">
        {index + 1}
      </span>
      <span className="flex-grow text-sm font-medium text-slate-700">{title}</span>
      <button 
        onClick={() => onRemove(id)} 
        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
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
    const allTopics = [...aiTopics, ...dbTopics];
    return allTopics.reduce((acc, topic) => {
      const category = topic.category || "Uncategorized";
      if (!acc[category]) acc[category] = [];
      acc[category].push(topic);
      return acc;
    }, {});
  }, [aiTopics, dbTopics]);

  const getBadgeStyle = (category) => {
    switch (category?.toLowerCase()) {
      case 'environmental': return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case 'governance': return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case 'labour': return "bg-rose-50 text-rose-700 border-rose-200";
      case 'economic': return "bg-blue-50 text-blue-700 border-blue-200";
      case 'social': return "bg-amber-50 text-amber-700 border-amber-200";
      default: return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const getBulletStyle = (category) => {
    switch (category?.toLowerCase()) {
      case 'environmental': return "bg-emerald-500";
      case 'governance': return "bg-indigo-500";
      case 'labour': return "bg-rose-500";
      case 'economic': return "bg-blue-500";
      case 'social': return "bg-amber-500";
      default: return "bg-slate-400";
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
      return industryMatch && frameworkMatch;
    });

    const newAvailable = filtered.filter(
      topic => !selectedTopics.some(st => st.id === topic.id)
    );
    setDbTopics(newAvailable);
  }, [selectedIndustries, selectedFramework, selectedTopics]);

  const handleAiSuggest = async () => {
    if (selectedIndustries.length === 0) return alert(t("materiality.alerts.select_industry"));
    setIsAiLoading(true);
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/surveys/get-ai-suggestions`,
        {
          industryNames: selectedIndustries.map(i => i.name),
          framework: selectedFramework
        }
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
    } catch (error) {
      alert(t("materiality.alerts.ai_failed"));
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
    <div className="bg-white p-6 lg:p-8 rounded-2xl shadow-sm border border-slate-200 font-sans">
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
          {t("materiality.title")}
        </h1>
        <p className="text-slate-500 mt-2">
          {t("materiality.subtitle")}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
        {/* Left Column: Available Topics */}
        <div className="xl:col-span-2 border border-slate-200 bg-white rounded-xl p-5 shadow-sm flex flex-col">
          
          <div className="flex items-center justify-between mb-5">
            <h2>{t("materiality.recommendations")}</h2>
            <Button 
              variant="outline" 
              size="sm" 
              className="border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition-all font-semibold"
              onClick={handleAiSuggest}
              disabled={isAiLoading || selectedIndustries.length === 0}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {isAiLoading ? t("materiality.thinking") : t("materiality.ai_suggest")}
            </Button>
          </div>
          
          <div className="space-y-4 mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder={t("materiality.search_topics")} 
                className="pl-9 bg-slate-50 border-slate-200 focus-visible:ring-blue-600 transition-all" 
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700 transition-all">
                    <span className="truncate">
                      {selectedIndustries.length > 0 ? selectedIndustries.map(i => i.name).join(', ') : t("materiality.select_industries")}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0 z-50 bg-white shadow-xl border border-slate-200 rounded-xl">
                  <Command>
                    <CommandInput placeholder={t("materiality.search_industries")} />
                    <CommandList>
                      <CommandEmpty>{t("materiality.no_industry_found")}</CommandEmpty>
                      <CommandGroup>
                        {industries.map((industry) => (
                          <CommandItem key={industry.id} onSelect={() => toggleIndustry(industry)} className="cursor-pointer">
                            <Check className={cn("mr-2 h-4 w-4 text-blue-600", selectedIndustries.some(i => i.id === industry.id) ? "opacity-100" : "opacity-0")} />
                            <span>{industry.name}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              <Select onValueChange={setSelectedFramework} defaultValue="all">
                <SelectTrigger className="bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 transition-all focus:ring-blue-600">
                  <SelectValue placeholder="Frameworks" />
                </SelectTrigger>
                <SelectContent className="z-50 bg-white shadow-xl border border-slate-200 rounded-xl">
                  <SelectItem value="all">{t("materiality.frameworks.all")}</SelectItem>
                  <SelectItem value="gri">{t("materiality.frameworks.gri")}</SelectItem>
                  <SelectItem value="sasb">{t("materiality.frameworks.sasb")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Topics List with Custom Scrollbar styles */}
          <div className="flex-1 overflow-y-auto pr-2 space-y-6 min-h-[400px] max-h-[600px] scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
            {["Environmental", "Social", "Governance", "Economic", "Labour"].map(category => (
              groupedTopics[category] && groupedTopics[category].length > 0 && (
                <div key={category}>
                  <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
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
                            ? "bg-blue-50/30 border-blue-100 hover:border-blue-300" 
                            : "bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50"
                        )}
                      >
                        <div className="flex items-start overflow-hidden pr-3">
                          <span className={cn("h-2.5 w-2.5 rounded-full mt-1.5 mr-3 shrink-0", getBulletStyle(topic.category))}></span>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-slate-700 leading-tight">{topic.title}</span>
                            {topic.isAiGenerated && (
                              <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                                <Sparkles className="h-3 w-3" /> {t("materiality.ai_suggestion_badge")}
                              </span>
                            )}
                          </div>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleAddTopic(topic)}
                          className="h-8 w-8 shrink-0 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full opacity-0 group-hover:opacity-100 transition-all focus:opacity-100"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        </div>

        {/* Right Column: Selected Topics */}
        <div className="xl:col-span-3 border border-slate-200 rounded-xl p-6 bg-slate-50 flex flex-col shadow-inner">
          <div className="flex justify-between items-start mb-6 pb-6 border-b border-slate-200">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{t("materiality.company_name")}</h2>
              <p className="text-slate-500 font-medium">{t("materiality.assessment_year")}</p>
              
              <div className="flex flex-wrap gap-2 mt-4">
                {Object.entries(categoryCounts).map(([category, count]) => (
                  <span key={category} className={cn("px-2.5 py-1 rounded-md text-xs font-semibold border", getBadgeStyle(category))}>
                    {category}: {count}
                  </span>
                ))}
                {Object.keys(categoryCounts).length === 0 && (
                  <span className="text-xs text-slate-400 italic">{t("materiality.no_topics_selected")}</span>
                )}
              </div>
            </div>
            <Button variant="ghost" size="icon" className="text-slate-400 hover:text-slate-700 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg transition-all">
              <Pencil className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              {t("materiality.selected_topics")}
              <Info className="h-4 w-4 text-slate-400" />
            </h3>
            <span className="text-sm text-slate-500">{selectedTopics.length} total</span>
          </div>

          <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={selectedTopics} strategy={verticalListSortingStrategy}>
              <div className="flex-1 overflow-y-auto min-h-[300px] max-h-[500px] pr-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
                {selectedTopics.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl p-8 bg-slate-50/50">
                    <Target className="h-12 w-12 mb-3 text-slate-300" />
                    <p className="font-medium text-slate-500">{t("materiality.empty_state.title")}</p>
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

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-200">
            <Button 
              onClick={() => navigate(`/app/surveys`)} 
              variant="outline"
              className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold"
            >
              {t("materiality.buttons.cancel")}
            </Button>
            <Button 
              onClick={handleCreateSurvey} 
              disabled={isCreatingSurvey || selectedTopics.length === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 font-semibold transition-all"
            >
              {isCreatingSurvey ? t("materiality.buttons.creating")  : t("materiality.buttons.create")}
            </Button>
          </div>
        </div>
      </div>

      {/* AI Suggestion Modal */}
      {isAiModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
          <div className="bg-white w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col rounded-2xl shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{t("materiality.modal.title")}</h2>
                  <p className="text-xs text-slate-500 font-medium">{t("materiality.modal.subtitle")}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setIsAiModalOpen(false)} className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full">
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Content body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 bg-slate-50/30">
              {["Environmental", "Social", "Governance", "Economic", "Labour"].map(category => {
                const topics = groupedAiTopics[category];
                if (!topics || topics.length === 0) return null;

                return (
                  <div key={category} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">
                      <h3 className="font-bold text-slate-800">{category}</h3>
                      <span className={cn("px-2.5 py-1 rounded-md text-xs font-bold uppercase border", getBadgeStyle(category))}>
                        {topics.length} {t("materiality.modal.suggestions")}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {topics.map(topic => (
                        <div key={topic.id} className="group flex justify-between items-center p-3 rounded-lg border border-transparent hover:border-slate-200 hover:bg-slate-50 transition-all">
                          <div className="flex flex-col pr-4">
                            <span className="text-sm font-semibold text-slate-700">{topic.title || topic.topic}</span>
                            {topic.gri_standards?.length > 0 && (
                              <span className="text-xs text-slate-500 mt-1 font-medium bg-slate-100 w-fit px-2 py-0.5 rounded">
                                GRI: {topic.gri_standards.join(", ")}
                              </span>
                            )}
                          </div>
                          <Button size="icon" variant="outline" onClick={() => handleAddTopic(topic)} className="shrink-0 h-8 w-8 text-blue-600 border-blue-200 hover:bg-blue-50 hover:border-blue-300 transition-all">
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex justify-end p-5 border-t border-slate-100 bg-white">
              <Button onClick={() => setIsAiModalOpen(false)} className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-6">
                {t("materiality.buttons.done_reviewing")}
              </Button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default MaterialityAssessmentPage;