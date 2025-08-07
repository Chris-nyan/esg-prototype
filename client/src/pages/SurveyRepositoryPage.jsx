import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, Search, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const SurveyRepositoryPage = () => {
  const { surveyId } = useParams();
  const navigate = useNavigate();
  const [survey, setSurvey] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSurveyDetails = async () => {
      try {
        // This is a placeholder for the survey response API endpoint
        // const response = await axios.get(`http://localhost:3001/api/surveys/${surveyId}`);
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}`);
        setSurvey(response.data);
        
        // Using mock data for testing
        // setSurvey({
        //   title: "Survey 08-04-2025 09:32:16",
        //   startDate: "04-Aug-2025",
        //   endDate: "29-Aug-2025",
        //   recipients: [
        //     { id: 1, name: "Aung", category: "Customers", external: "External", status: "Responded", email: "chrisrecyglo@gmail.com" },
        //     { id: 2, name: "Chris", category: "Customers", external: "External", status: "Awaiting", email: "it@recyglo.com" },
        //   ]
        // });
      } catch (error) {
        console.error("Failed to fetch survey details:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSurveyDetails();
  }, [surveyId]);

  if (isLoading) {
    return <div>Loading survey details...</div>;
  }

  if (!survey) {
    return <div>Survey not found.</div>;
  }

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
                <span className="text-blue-500">Active</span> • Start date {survey.startDate} • End date {survey.endDate}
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
              <Input placeholder="Search stakeholder" className="pl-10" />
            </div>
          </div>

          <Table>
            <TableHeader>
              {/* The header is part of the rows in this design */}
            </TableHeader>
            <TableBody>
              {survey.recipients.map((stakeholder) => (
                <TableRow key={stakeholder.id} className="border-b">
                  <TableCell className="w-16">
                    <div className="w-10 h-10 bg-orange-100 text-orange-800 rounded-full flex items-center justify-center font-bold">
                      {stakeholder.name.substring(0, 2).toUpperCase()}
                    </div>
                  </TableCell>
                  <TableCell className="font-semibold">{stakeholder.name}</TableCell>
                  <TableCell>{stakeholder.category}</TableCell>
                  <TableCell className="text-orange-600">{stakeholder.external}</TableCell>
                  <TableCell>
                    <span className={cn("px-2 py-1 rounded-full text-xs", stakeholder.status === 'Responded' ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800")}>
                      {stakeholder.status}
                    </span>
                  </TableCell>
                  <TableCell>{stakeholder.email}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon">
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>
    </div>
  );
};

export default SurveyRepositoryPage;
