import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '@/services/api'; // Make sure this path is correct
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, PlusCircle, CheckCircle, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

const AllSurveysPage = () => {
  const navigate = useNavigate();
  const [surveys, setSurveys] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSurveys = async () => {
      try {
        // const response = await axios.get('http://localhost:3001/api/surveys');
        // const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/surveys`);
        const response = await api.get('/api/surveys');
        setSurveys(response.data);
      } catch (error) {
        console.error("Failed to fetch surveys:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSurveys();
  }, []);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Survey repository</h1>
        <Button onClick={() => navigate('/app/materiality-assessment')}>
          <PlusCircle className="h-4 w-4 mr-2" />
          Create survey
        </Button>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">Quick filter:</p>
          {/* Add filter logic here in the future */}
          <Button variant="outline" size="sm">Current year</Button>
          <Button variant="outline" size="sm" className="text-green-600 border-green-200">
            <CheckCircle className="h-4 w-4 mr-2" />
            Completed
          </Button>
          <Button variant="outline" size="sm" className="text-orange-600 border-orange-200">
            <FileText className="h-4 w-4 mr-2" />
            Draft
          </Button>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Search" className="pl-10" />
        </div>
      </div>

      {isLoading ? (
        <p>Loading surveys...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {surveys.map((survey) => (
            <Card key={survey.id}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold">{survey.title}</h3>
                  <span className={cn("text-xs font-medium px-2 py-1 rounded-full", survey.status === 'draft' ? "bg-orange-100 text-orange-800" : "bg-green-100 text-green-800")}>
                    {survey.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-4">Create on {formatDate(survey.createdAt)}</p>
                
                {survey.status !== 'draft' && (
                  <div className="flex gap-8 text-sm mb-4">
                    <div>
                      <p className="font-bold">{survey.recipients.filter(r => r.isSubmitted).length}</p>
                      <p className="text-gray-500">Responded</p>
                    </div>
                    <div>
                      <p className="font-bold">{survey.recipients.length}</p>
                      <p className="text-gray-500">Participants</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 mt-4">
                  {survey.status === 'draft' ? (
                    <>
                      <Button className="flex-1" onClick={() => navigate(`/app/create-survey/${survey.id}`)}>Continue editing</Button>
                      <Button variant="destructive" className="flex-1">Delete</Button>
                    </>
                  ) : (
                    <Button className="w-full" onClick={() => navigate(`/app/surveys/${survey.id}`)}>View details</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>
    </div>
  );
};

export default AllSurveysPage;
