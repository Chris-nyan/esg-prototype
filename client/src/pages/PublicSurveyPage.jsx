import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Import UI components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GripVertical, X } from 'lucide-react';

// Sortable Item for the interactive list
function SortableTopicItem({ id, title, index, onRemove }) {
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

const PublicSurveyPage = () => {
  const { accessToken } = useParams();
  const [survey, setSurvey] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  
  const [userTopics, setUserTopics] = useState([]);
  const [industryTopics, setIndustryTopics] = useState([]); // Changed from allTopics
  const [topicToAdd, setTopicToAdd] = useState('');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchInitialData = async () => {
      if (!accessToken) return;
      try {
        // 🔥 FIX 1: Clean the URL so we never get broken "double slash" paths
        const apiUrl = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

        // Fetch Survey
        const surveyResponse = await axios.get(`${apiUrl}/api/surveys/public/${accessToken}`);
        setSurvey(surveyResponse.data);
        
        if (surveyResponse.data && surveyResponse.data.topics) {
          setUserTopics(surveyResponse.data.topics.map(t => t.topic));
        }

        // Fetch Industry Topics
        const industryTopicsResponse = await axios.get(`${apiUrl}/api/surveys/public/${accessToken}/industry-topics`);
        setIndustryTopics(industryTopicsResponse.data);

      } catch (err) {
        // 🔥 FIX 2: Stop guessing the error! Log the EXACT error from the backend.
        console.error("PUBLIC SURVEY ERROR:", err.response || err);
        setError(err.response?.data?.error || 'Failed to load. Press F12 and check the Console tab for the exact error!');
      } finally {
        setIsLoading(false);
      }
    };
    fetchInitialData();
  }, [accessToken]);

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setUserTopics((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleAddTopic = () => {
    if (topicToAdd && !userTopics.some(t => t.id === topicToAdd)) {
      // Use the correct state variable: industryTopics
      const topic = industryTopics.find(t => t.id === topicToAdd);
      if (topic) {
        setUserTopics([...userTopics, topic]);
        setTopicToAdd('');
      }
    }
  };

  const handleRemoveTopic = (topicId) => {
    setUserTopics(userTopics.filter(t => t.id !== topicId));
  };
  
  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
        const apiUrl = import.meta.env.VITE_API_URL;
        await axios.post(`${apiUrl}/api/surveys/public/${accessToken}/submit`, {
            rankedTopics: userTopics,
            comment: comment
        });
        setIsEditing(false);
        setSurvey(null);
        setError('');
    } catch (error) {
        setError('Failed to submit survey. Please try again.');
    } finally {
        setIsSubmitting(false);
    }
  };

  if (isLoading) return <div className="flex justify-center items-center h-screen">Loading survey...</div>;
  if (!survey && !error) return <div className="flex justify-center items-center h-screen text-2xl font-bold text-green-600">Thank you for your submission!</div>;
  if (error) return <div className="flex justify-center items-center h-screen text-red-500">{error}</div>;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <h1 className="text-2xl font-bold mb-2">Material topic selection & ranking</h1>
      <Card className="w-full max-w-4xl">
        <CardHeader>
          <CardTitle>{survey.title || 'Topic selection & ranking'}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left Side: Topic List */}
          <div>
            <ul className="space-y-2">
              {/* 🔥 FIX: Added a ? after topics so it won't crash if it's empty */}
              {survey.topics?.map((surveyTopic) => (
                <li key={surveyTopic.id} className="p-3 bg-gray-100 rounded-md flex items-center">
                  <span className="font-bold text-gray-600 mr-4">{surveyTopic.adminPriority}</span>
                  {/* Added a ? here too just in case! */}
                  <span>{surveyTopic.topic?.title}</span> 
                </li>
              ))}
            </ul>
          </div>

          {/* Right Side: Changes based on isEditing state */}
          {isEditing ? (
            // --- EDITING VIEW ---
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Select and rank topics</h2>
              <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={userTopics} strategy={verticalListSortingStrategy}>
                  <div className="h-80 overflow-y-auto ">
                    {userTopics.map((topic, index) => (
                      <SortableTopicItem key={topic.id} id={topic.id} title={topic.title} index={index} onRemove={handleRemoveTopic} />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
              <div className="flex gap-2">
                <Select onValueChange={setTopicToAdd} value={topicToAdd}>
                    <SelectTrigger><SelectValue placeholder="Add another topic..." /></SelectTrigger>
                    {/* --- THIS IS THE STYLING FIX --- */}
                    <SelectContent className="bg-white shadow-xl border">
                        {/* Use the correct state variable: industryTopics */}
                        {industryTopics.filter(t => !userTopics.some(ut => ut.id === t.id)).map(topic => (
                            <SelectItem key={topic.id} value={topic.id}>{topic.title} </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Button onClick={handleAddTopic}>Add</Button>
              </div>
              <div>
                <Textarea placeholder="Add any comments here..." value={comment} onChange={(e) => setComment(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2">
                {/* 🔥 FIX: Added ? and fallback array */}
                <Button variant="outline" onClick={() => setUserTopics(survey.topics?.map(t => t.topic) || [])}>Clear all</Button>
                <Button onClick={handleSubmit} disabled={isSubmitting}>{isSubmitting ? 'Submitting...' : 'Submit'}</Button>
              </div>
            </div>
          ) : (
            // --- INITIAL VIEW ---
            <div className="flex flex-col items-center justify-center text-center">
              <h2 className="text-lg font-semibold mb-2">Do you agree with our recommended default topics selection and ranking?</h2>
              <p className="text-gray-600 mb-6">Please have a look at the recommended list of topics on the left and let us know what you think.</p>
              <div className="flex gap-4">
                <Button size="lg" className="bg-green-600 hover:bg-green-700" onClick={handleSubmit}>Yes, I agree</Button>
                <Button size="lg" variant="outline" onClick={() => setIsEditing(true)}>No, I want to propose changes</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PublicSurveyPage;
