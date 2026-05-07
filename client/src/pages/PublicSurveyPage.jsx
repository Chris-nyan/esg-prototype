import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Import UI components
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GripVertical, CheckCircle2, ListFilter, ArrowRight, Loader2, Plus, Trash2, Info, ChevronUp, ChevronDown, Heart } from 'lucide-react';
import { cn } from "@/lib/utils";

// --- Advanced Priority Item ---
function SortableTopicItem({ id, title, index, total, onRemove, onMoveUp, onMoveDown }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 'auto',
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={cn(
        "group relative flex items-center bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border transition-all mb-4",
        isDragging ? "shadow-2xl border-blue-500 scale-[1.02]" : "shadow-sm border-slate-100 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-900"
      )}
    >
      <div {...attributes} {...listeners} className="cursor-grab p-2 mr-2 text-slate-300 hover:text-blue-500 transition-colors shrink-0">
        <GripVertical className="h-6 w-6" />
      </div>

      <div className={cn(
        "h-12 w-12 rounded-2xl flex items-center justify-center font-black text-xl mr-5 shrink-0 transition-colors shadow-inner",
        index < 3 
          ? "bg-blue-600 text-white" 
          : "bg-slate-100 dark:bg-slate-800 text-slate-400"
      )}>
        {index + 1}
      </div>

      <div className="flex-grow min-w-0 text-left">
        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg truncate pr-4">
          {title}
        </h3>
      </div>

      <div className="flex flex-col gap-1 mr-4 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex">
        <button onClick={() => onMoveUp(index)} disabled={index === 0} className="p-1 hover:text-blue-600 disabled:text-slate-200 text-slate-400 transition-colors">
          <ChevronUp className="h-5 w-5" />
        </button>
        <button onClick={() => onMoveDown(index)} disabled={index === total - 1} className="p-1 hover:text-blue-600 disabled:text-slate-200 text-slate-400 transition-colors">
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      <button onClick={() => onRemove(id)} className="h-10 w-10 flex items-center justify-center rounded-xl text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all shrink-0">
        <Trash2 className="h-5 w-5" />
      </button>
    </div>
  );
}

const PublicSurveyPage = () => {
  const { accessToken } = useParams();
  const [survey, setSurvey] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [userTopics, setUserTopics] = useState([]);
  const [industryTopics, setIndustryTopics] = useState([]);
  const [topicToAdd, setTopicToAdd] = useState('');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  useEffect(() => {
    const fetchInitialData = async () => {
      if (!accessToken) return;
      try {
        const apiUrl = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
        const res = await axios.get(`${apiUrl}/api/surveys/public/${accessToken}`);
        setSurvey(res.data);
        if (res.data?.topics) setUserTopics(res.data.topics.map(t => t.topic));
        const ind = await axios.get(`${apiUrl}/api/surveys/public/${accessToken}/industry-topics`);
        setIndustryTopics(ind.data);
      } catch (err) { setError('Access Denied. Link may be expired.'); } finally { setIsLoading(false); }
    };
    fetchInitialData();
  }, [accessToken]);

  const handleMoveUp = (index) => { if (index !== 0) setUserTopics(prev => arrayMove(prev, index, index - 1)); };
  const handleMoveDown = (index) => { if (index !== userTopics.length - 1) setUserTopics(prev => arrayMove(prev, index, index + 1)); };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setUserTopics((items) => {
        const oldIndex = items.findIndex(i => i.id === active.id);
        const newIndex = items.findIndex(i => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleAddTopic = () => {
    const topic = industryTopics.find(t => t.id === topicToAdd);
    if (topic && !userTopics.some(t => t.id === topic.id)) {
      setUserTopics([...userTopics, topic]);
      setTopicToAdd('');
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const apiUrl = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
      await axios.post(`${apiUrl}/api/surveys/public/${accessToken}/submit`, { rankedTopics: userTopics, comment });
      setIsSuccess(true); // 🔥 Triggers the Thank You UI
    } catch (error) { setError('Submission failed.'); } finally { setIsSubmitting(false); }
  };

  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950"><Loader2 className="h-10 w-10 animate-spin text-blue-600" /></div>;
  
  // 🔥 --- THANK YOU STATE UI ---
  if (isSuccess) return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex items-center justify-center p-6 text-center">
      <div className="max-w-xl bg-white dark:bg-slate-900 p-12 rounded-[3.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 animate-in zoom-in duration-500">
        <div className="h-28 w-28 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-10 shadow-inner group">
          <Heart className="h-14 w-14 fill-current group-hover:scale-110 transition-transform duration-300" />
        </div>
        <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter mb-4 uppercase">Thank You!</h2>
        <p className="text-xl text-slate-500 dark:text-slate-400 font-medium mb-12 leading-relaxed">
          Your priorities have been submitted. We appreciate you taking the time to help us shape our ESG strategy.
        </p>
        <div className="space-y-4">
            <Button 
                className="w-full h-18 bg-blue-600 hover:bg-blue-700 text-white rounded-[2rem] font-black text-xl shadow-xl shadow-blue-500/20 transition-all" 
                onClick={() => window.close()}
            >
                Done
            </Button>
            <p className="text-sm text-slate-400 font-bold uppercase tracking-widest">RecyGlo Sustainability Portal</p>
        </div>
      </div>
    </div>
  );

  if (error) return <div className="min-h-screen flex items-center justify-center p-4 text-red-500 font-bold">{error}</div>;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-left pb-40">
      <div className="sticky top-0 z-50 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="h-10 w-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-500/30"><ListFilter className="h-6 w-6" /></div>
             <span className="font-black text-xl tracking-tighter text-slate-900 dark:text-white uppercase italic">RecyGlo</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest border border-slate-200 dark:border-slate-700">
            <Info className="h-3.5 w-3.5" /> Stakeholder Portal
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 pt-16">
        <div className="mb-16">
          <h1 className="text-5xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter leading-[0.85] mb-6 uppercase">{survey.title || 'Topic Prioritization'}</h1>
          <p className="text-xl text-slate-500 dark:text-slate-400 font-medium leading-relaxed max-w-2xl">
            Rank these ESG topics based on their importance. Drag to reorder, or use the arrows to set the ranking.
          </p>
        </div>

        {!isEditing ? (
          <div className="animate-in fade-in slide-in-from-bottom-10 duration-700">
            <div className="grid grid-cols-1 gap-4 text-left">
              {userTopics.map((topic, idx) => (
                <div key={topic.id} className="flex items-center gap-6 p-8 rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm group hover:shadow-md transition-shadow">
                  <span className="text-4xl font-black text-slate-100 dark:text-slate-800 group-hover:text-blue-500/20 transition-colors leading-none">0{idx + 1}</span>
                  <span className="text-xl font-bold text-slate-700 dark:text-slate-200">{topic.title}</span>
                </div>
              ))}
            </div>
            <div className="fixed bottom-10 left-6 right-6 z-50">
              <div className="max-w-xl mx-auto bg-slate-900/90 dark:bg-blue-600/90 backdrop-blur-xl rounded-[2.5rem] p-4 shadow-2xl flex items-center justify-between border border-white/10">
                <Button variant="ghost" className="text-white hover:bg-white/10 font-bold px-8 rounded-full h-14" onClick={() => setIsEditing(true)}>Adjust Ranking</Button>
                <Button className="bg-white text-slate-900 hover:bg-slate-100 font-black px-10 rounded-[1.8rem] h-14 shadow-lg shadow-black/20" onClick={handleSubmit}>Looks Good</Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-12 animate-in fade-in slide-in-from-right-10 duration-500 text-left">
            <div>
              <div className="flex items-center justify-between mb-8"><h2 className="text-xs font-black text-blue-600 uppercase tracking-[0.4em]">Rank by Importance</h2><div className="h-px flex-grow mx-8 bg-slate-100 dark:bg-slate-800" /></div>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={userTopics} strategy={verticalListSortingStrategy}>
                  <div>
                    {userTopics.map((topic, index) => (
                      <SortableTopicItem key={topic.id} id={topic.id} title={topic.title} index={index} total={userTopics.length} onRemove={(id) => setUserTopics(userTopics.filter(t => t.id !== id))} onMoveUp={handleMoveUp} onMoveDown={handleMoveDown} />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
              <div className="mt-8 p-3 rounded-[2.5rem] bg-slate-100 dark:bg-slate-800 flex items-center gap-3">
                <Select onValueChange={setTopicToAdd} value={topicToAdd}>
                  <SelectTrigger className="bg-transparent border-none focus:ring-0 h-12 shadow-none font-bold text-slate-500"><SelectValue placeholder="Add another relevant issue..." /></SelectTrigger>
                  <SelectContent className="rounded-3xl shadow-2xl border-slate-200 dark:border-slate-800">
                    {industryTopics.filter(t => !userTopics.some(ut => ut.id === t.id)).map(topic => (
                      <SelectItem key={topic.id} value={topic.id} className="rounded-2xl my-1">{topic.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={handleAddTopic} className="bg-slate-900 dark:bg-blue-500 text-white rounded-full h-12 w-12 flex items-center justify-center p-0 shrink-0 shadow-lg"><Plus className="h-6 w-6" /></Button>
              </div>
            </div>
            <div className="space-y-6">
               <h2 className="text-xs font-black text-blue-600 uppercase tracking-[0.4em]">Additional Rationale</h2>
               <Textarea placeholder="Why is this order important?" className="min-h-[180px] rounded-[2rem] bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 focus:border-blue-500 transition-all text-lg p-8 shadow-sm text-slate-800 dark:text-slate-100" value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-6 pt-10">
               <Button onClick={handleSubmit} disabled={isSubmitting || userTopics.length === 0} className="w-full h-20 bg-blue-600 hover:bg-blue-700 text-white rounded-[2rem] font-black text-2xl shadow-2xl shadow-blue-500/20 transition-all active:scale-95 group">
                 {isSubmitting ? <Loader2 className="animate-spin h-8 w-8" /> : <>SUBMIT PRIORITIES <ArrowRight className="ml-4 h-8 w-8 group-hover:translate-x-2 transition-transform" /></>}
               </Button>
               <Button variant="link" className="text-slate-400 font-bold uppercase tracking-widest text-[10px]" onClick={() => { setIsEditing(false); setUserTopics(survey.topics?.map(t => t.topic) || []); }}>Clear All Changes</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PublicSurveyPage;