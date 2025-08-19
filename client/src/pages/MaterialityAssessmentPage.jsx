import React, { useState, useEffect, useMemo } from 'react';
<<<<<<< Updated upstream
import axios from 'axios';
=======
import api from '@/services/api.js'; // Make sure the path is correct
import { useNavigate } from 'react-router-dom';
>>>>>>> Stashed changes
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';


// Import UI components
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, GripVertical, X, Info, Pencil, ChevronsUpDown, Check, ThumbsUp } from 'lucide-react';
import { cn } from "@/lib/utils";

// ... (SelectedTopicItem component remains the same) ...
function SelectedTopicItem({ id, title, index, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="flex items-center bg-white p-3 rounded-lg border mb-2">
      <div {...attributes} {...listeners} className="cursor-grab p-2">
        <GripVertical className="h-5 w-5 text-gray-400" />
      </div>
      <span className="font-semibold text-gray-500 mr-4">{index + 1}</span>
      <span className="flex-grow text-gray-800">{title}</span>
      <button onClick={() => onRemove(id)} className="p-2 text-gray-500 hover:text-red-600">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}


const MaterialityAssessmentPage = () => {
  const [industries, setIndustries] = useState([]);
  const [selectedIndustries, setSelectedIndustries] = useState([]);
  const [selectedFramework, setSelectedFramework] = useState('gri'); // Default to GRI
  const [allTopicsData, setAllTopicsData] = useState([]);
  const [availableTopics, setAvailableTopics] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

<<<<<<< Updated upstream
  // --- Logic to calculate category counts ---
=======
  const [stakeholderRankedTopics, setStakeholderRankedTopics] = useState([]);
  const [showRankingSuggestion, setShowRankingSuggestion] = useState(false);


  // ... (categoryCounts, getBadgeStyle, getBulletStyle helpers remain the same) ...
>>>>>>> Stashed changes
  const categoryCounts = useMemo(() => {
    return selectedTopics.reduce((acc, topic) => {
      if (topic.category) {
        acc[topic.category] = (acc[topic.category] || 0) + 1;
      }
      return acc;
    }, {});
  }, [selectedTopics]);

  // --- Helper to style badges based on category ---
  const getBadgeStyle = (category) => {
    switch (category?.toLowerCase()) {
      case 'environmental': return "bg-green-100 text-green-800";
      case 'governance': return "bg-gray-200 text-gray-800";
      case 'labour': return "bg-red-100 text-red-800";
      case 'economic': return "bg-blue-100 text-blue-800";
      case 'social': return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  // --- New helper to style bullet points based on category ---
  const getBulletStyle = (category) => {
    switch (category?.toLowerCase()) {
      case 'environmental': return "bg-green-500";
      case 'governance': return "bg-gray-500";
      case 'labour': return "bg-red-500";
      case 'economic': return "bg-blue-500";
      case 'social': return "bg-yellow-500";
      default: return "bg-gray-400";
    }
  };

  // ... (All useEffect and handler functions remain the same) ...
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
<<<<<<< Updated upstream
        const response = await axios.get('http://localhost:3001/api/materiality/industries');
        setIndustries(response.data);
      } catch (error) { console.error("Error fetching industries:", error); }
    };
    fetchIndustries();
  }, []);

  useEffect(() => {
    if (selectedIndustries.length === 0) {
      setAvailableTopics([]);
      return;
    }
    const fetchTopics = async () => {
      try {
        const industryIds = selectedIndustries.map(i => i.id).join(',');
        const response = await axios.get(`http://localhost:3001/api/materiality/topics?industryIds=${industryIds}&framework=${selectedFramework}`);
        const newAvailable = response.data.filter(topic => !selectedTopics.some(st => st.id === topic.id));
        setAvailableTopics(newAvailable);
      } catch (error) { console.error("Error fetching topics:", error); }
    };
=======
        // --- Get token from localStorage ---
        const token = localStorage.getItem("token");

        // const [industryResponse, allTopicsResponse, resultsResponse] = await Promise.all([
        //   axios.get(`${import.meta.env.VITE_API_URL}/api/materiality/industries`, {
        //     headers: { Authorization: `Bearer ${token}` }
        //   }),
        //   axios.get(`${import.meta.env.VITE_API_URL}/api/materiality/all-topics`, {
        //     headers: { Authorization: `Bearer ${token}` }
        //   }),
        //   axios.get(`${import.meta.env.VITE_API_URL}/api/surveys/results/latest`, {
        //     headers: { Authorization: `Bearer ${token}` }
        //   })
        // ]);
        const [industryResponse, allTopicsResponse, resultsResponse] = await Promise.all([
          api.get('/api/materiality/industries'),
          api.get('/api/materiality/all-topics'),
          api.get('/api/surveys/results/latest')
        ]);

        const industriesData = industryResponse.data;
        setIndustries(industriesData);
        setAllTopicsData(allTopicsResponse.data);

        // --- Set first industry as default ---
        if (industriesData.length > 0) {
          setSelectedIndustries([industriesData[0]]);
        }

        if (resultsResponse.data.chartData && resultsResponse.data.chartData.length > 0) {
          const rankedTopicsFromSurvey = resultsResponse.data.chartData
            .map(item => allTopicsResponse.data.find(t => t.title === item.name))
            .filter(Boolean);

          setStakeholderRankedTopics(rankedTopicsFromSurvey);
          setShowRankingSuggestion(true);
        }
      } catch (error) {
        console.error("Error fetching initial data:", error);
      }
    };

    fetchInitialData();
  }, []);

  useEffect(() => {
    const fetchTopics = async () => {
      // --- Only fetch topics if industry is selected ---
      if (selectedIndustries.length === 0) {
        setAvailableTopics([]);
        return;
      }
      try {
        const token = localStorage.getItem("token");
        const industryIds = selectedIndustries.map(i => i.id).join(',');
        // const response = await axios.get(
        //   `${import.meta.env.VITE_API_URL}/api/materiality/topics?industryIds=${industryIds}&framework=${selectedFramework}`,
        //   {
        //     headers: { Authorization: `Bearer ${token}` }
        //   }
        // );
        const response = await api.get(`/api/materiality/topics?industryIds=${industryIds}&framework=${selectedFramework}`);
        const newAvailable = response.data.filter(
          topic => !selectedTopics.some(st => st.id === topic.id)
        );
        setAvailableTopics(newAvailable);
      } catch (error) {
        console.error("Error fetching topics:", error);
        setAvailableTopics([]);
      }
    };
>>>>>>> Stashed changes
    fetchTopics();
  }, [selectedIndustries, selectedFramework, selectedTopics]);

  const handleAddTopic = (topicToAdd) => {
    setSelectedTopics((prev) => [...prev, topicToAdd]);
  };

  const handleRemoveTopic = (topicId) => {
    setSelectedTopics((prev) => prev.filter(topic => topic.id !== topicId));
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

<<<<<<< Updated upstream
=======
  const handleCreateSurvey = async () => {
    if (selectedTopics.length === 0 || selectedIndustries.length === 0) {
      alert("Please select at least one industry and one topic.");
      return;
    }
    setIsCreatingSurvey(true);

    try {
      // Get token from localStorage (or however you stored it after login)
      const token = localStorage.getItem("token");

      // const response = await axios.post(
      //   `${import.meta.env.VITE_API_URL}/api/surveys`,
      //   {
      //     selectedTopics: selectedTopics,
      //     industryId: selectedIndustries[0].id,
      //   },
      //   {
      //     headers: {
      //       Authorization: `Bearer ${token}`,
      //     },
      //   }
      // );
      const response = await api.post('/api/surveys', {
        selectedTopics: selectedTopics,
        industryId: selectedIndustries[0].id,
      });

      const newSurvey = response.data;
      navigate(`/app/create-survey/${newSurvey.id}`);
    } catch (error) {
      console.error("Failed to create survey:", error);
      alert("Error: Could not create survey.");
    } finally {
      setIsCreatingSurvey(false);
    }
  };

  const handleAcceptRanking = () => {
    setSelectedTopics(stakeholderRankedTopics);
    setShowRankingSuggestion(false);
  };

>>>>>>> Stashed changes
  return (
    <div className="bg-white p-6 rounded-lg">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Add topics</h1>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        
        {/* Left Column: Available Topics */}
        <div className="border rounded-lg p-4 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Topic recommendations</h2>
            <Info className="h-4 w-4 text-gray-400" />
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="Search" className="pl-10" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" aria-expanded={isPopoverOpen} className="w-full justify-between">
                  <span className="truncate">
                    {selectedIndustries.length > 0 ? selectedIndustries.map(i => i.name).join(', ') : "Select industry..."}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[200px] p-0 z-50 bg-white shadow-xl border" >
                <Command>
                  <CommandInput placeholder="Search industries..." />
                  <CommandList>
                    <CommandEmpty>No industry found.</CommandEmpty>
                    <CommandGroup>
                      {industries.map((industry) => (
                        <CommandItem key={industry.id} onSelect={() => toggleIndustry(industry)} className="flex items-center">
                          <Check className={cn("mr-2 h-4 w-4", selectedIndustries.some(i => i.id === industry.id) ? "opacity-100" : "opacity-0")} />
                          <span>{industry.name}</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <Select onValueChange={setSelectedFramework} value={selectedFramework}>
              <SelectTrigger>
                <SelectValue placeholder="Frameworks" />
              </SelectTrigger>
              <SelectContent className="z-50 bg-white shadow-xl border">
                <SelectItem value="all">All Frameworks</SelectItem>
                <SelectItem value="gri">GRI</SelectItem>
                <SelectItem value="sasb">SASB</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 h-96 overflow-y-auto">
            {availableTopics.map(topic => (
              <div key={topic.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50">
                <div className="flex items-center">
                  <span className={cn("h-2 w-2 rounded-full mr-3", getBulletStyle(topic.category))}></span>
                  <span>{topic.title}</span>
                </div>
                <Button variant="ghost" size="icon" onClick={() => handleAddTopic(topic)}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Selected Topics */}
        <div className="border rounded-lg p-4 bg-gray-50/50 lg:col-span-3">
<<<<<<< Updated upstream
=======
          {showRankingSuggestion && (
            <Card className="mb-6 bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-blue-800 flex items-center gap-2">
                  <ThumbsUp className="h-5 w-5" />
                  Stakeholder Ranking Suggestion
                </CardTitle>
                <CardDescription>Based on the latest survey, here is the final topic ranking from your stakeholders.</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="list-decimal list-inside text-sm space-y-1 mb-4">
                  {stakeholderRankedTopics.map(topic => <li key={topic.id}>{topic.title}</li>)}
                </ol>
                <div className="flex gap-2">
                  <Button onClick={handleAcceptRanking}>Accept Final Ranking</Button>
                  <Button variant="ghost" onClick={() => setShowRankingSuggestion(false)}>Keep My Ranking</Button>
                </div>
              </CardContent>
            </Card>
          )}

>>>>>>> Stashed changes
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="font-bold">RECYGLO COMPANY PTE LTD's 2025 Mate...</h2>
              {/* --- This section now renders badges dynamically --- */}
              <div className="flex flex-wrap gap-2 mt-2 text-xs">
                {Object.entries(categoryCounts).map(([category, count]) => (
                  <span key={category} className={cn("px-2 py-1 rounded-full", getBadgeStyle(category))}>
                    {category}: {count}
                  </span>
                ))}
              </div>
            </div>
            <Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>
          </div>
          <div className="flex items-center mb-4">
            <h3 className="font-semibold">Selected topics</h3>
            <Info className="h-4 w-4 text-gray-400 ml-2" />
          </div>
          
          <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={selectedTopics} strategy={verticalListSortingStrategy}>
              <div className="h-96 overflow-y-auto">
                {selectedTopics.map((topic, index) => (
                  <SelectedTopicItem key={topic.id} id={topic.id} title={topic.title} index={index} onRemove={handleRemoveTopic} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          
          <div className="flex justify-end gap-4 mt-6">
<<<<<<< Updated upstream
            <Button variant="outline">Start report</Button>
            <Button>View active survey</Button>
=======
            <Button onClick={() => navigate('/app/report/start')} variant="outline">Start Report</Button>
            <Button onClick={handleCreateSurvey} disabled={isCreatingSurvey}>
              {isCreatingSurvey ? 'Creating...' : 'Create Survey'}
            </Button>
>>>>>>> Stashed changes
          </div>
        </div>

      </div>
    </div>
  );
};

export default MaterialityAssessmentPage;
