import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '@/services/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Download, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

const SurveyRepositoryPage = () => {
  const { surveyId } = useParams();
  const navigate = useNavigate();
  const [survey, setSurvey] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");


  useEffect(() => {
    const fetchSurveyDetails = async () => {
      try {
        // const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}`);
        const response = await api.get(`/surveys/${surveyId}`);
        setSurvey(response.data);
      } catch (error) {
        console.error("Failed to fetch survey details:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSurveyDetails();
  }, [surveyId]);

  const formatDate = (dateString) => new Date(dateString).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  if (isLoading) return <div>Loading survey details...</div>;
  if (!survey) return <div>Survey not found.</div>;


  const filteredRecipients = survey.recipients.filter((stakeholder) => {
    const target = (stakeholder.name || stakeholder.email || "").toLowerCase();
    return target.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Survey repository</h1>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-semibold">{survey.title}</h2>
              <p className="text-sm text-gray-500">
                <span className="text-blue-500">Active</span> • Start date {formatDate(survey.createdAt)} • End date {formatDate(survey.createdAt)}
              </p>
            </div>
            <Button variant="outline" className="bg-green-50 text-green-800 border-green-200 hover:bg-green-100">
              <Download className="h-4 w-4 mr-2" />
              Download survey result
            </Button>
          </div>

          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold">Stakeholder response</h3>
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              {/* <Input placeholder="Search stakeholder" className="pl-10" /> */}
              <Input
                placeholder="Search stakeholder"
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <Accordion type="single" collapsible className="w-full">
            {filteredRecipients.map((stakeholder) => (
              <AccordionItem value={`item-${stakeholder.id}`} key={stakeholder.id}>
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-4 w-full text-sm">
                    <div className="w-10 h-10 bg-orange-100 text-orange-800 rounded-full flex items-center justify-center font-bold">
                      {(stakeholder.name || stakeholder.email).substring(0, 2).toUpperCase()}
                    </div>
                    <span className="font-semibold w-1/5 text-left">{stakeholder.name || 'N/A'}</span>
                    <span className="w-1/5 text-left text-gray-600">{stakeholder.category || 'N/A'}</span>
                    <span className="w-1/5 text-left text-orange-600">{stakeholder.external || 'N/A'}</span>
                    <span className={cn("px-2 py-1 rounded-full text-xs", stakeholder.isSubmitted ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800")}>
                      {stakeholder.isSubmitted ? 'Responded' : 'Awaiting'}
                    </span>
                    <span className="w-1/5 text-left text-gray-600">{stakeholder.email}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="p-4 bg-gray-50 rounded-b-md space-y-4">
                  {stakeholder.isSubmitted ? (
                    <>
                      <div>
                        <h4 className="font-semibold mb-2">Topic ranking</h4>
                        <ol className="list-decimal list-inside text-sm space-y-1">
                          {stakeholder.responses.map(response => (
                            <li key={response.id}>{response.topic.title}</li>
                          ))}
                        </ol>
                      </div>
                      {stakeholder.comment && (
                        <div>
                          <h4 className="font-semibold mb-2">Comment</h4>
                          <p className="text-sm text-gray-700 italic">"{stakeholder.comment}"</p>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-gray-500">This stakeholder has not responded yet.</p>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>
    </div>
  );
};

export default SurveyRepositoryPage;
