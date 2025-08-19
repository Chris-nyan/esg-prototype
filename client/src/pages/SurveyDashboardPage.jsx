import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '@/services/api'; // Make sure this path is correct

import { toPng } from 'html-to-image';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import ProgressStepper from '@/components/common/ProgressStepper';

import { Download, PlusCircle, Eye, Search, MessageSquare, Trash2, Info, Pencil, FileCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

// ... (CustomYAxisTick and CustomTooltip components remain the same) ...
const CustomYAxisTick = ({ x, y, payload }) => {
  const topicName = payload.value;
  if (!topicName || typeof topicName !== 'string') return null;

  const topicNameParts = topicName.split(' ');
  const firstLine = topicNameParts.slice(0, 3).join(' ');
  const secondLine = topicNameParts.slice(3).join(' ');
  return (
    <g transform={`translate(${x},${y})`}>
      <foreignObject x={-165} y={-25} width="160" height="50">
        <div className="w-full h-full p-2 border bg-green-50 rounded-md flex items-center gap-2 text-left">
          <div className="font-bold text-sm text-gray-700">{payload.index + 1}</div>
          <div className="text-xs leading-tight text-gray-800">
            {firstLine}
            {secondLine && <br />}
            {secondLine}
          </div>
        </div>
      </foreignObject>
    </g>
  );
};
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-800 text-white p-2 rounded-md text-sm shadow-lg">
        <p className="font-bold">{`${label}`}</p>
        {payload.map(pld => (
          <p key={pld.dataKey}>{`${pld.name}: ${pld.value.toFixed(1)}`}</p>
        ))}
      </div>
    );
  }
  return null;
};


const SurveyDashboardPage = () => {
  const navigate = useNavigate();
  const chartRef = useRef(null);
  const [chartData, setChartData] = useState([]);
  const [surveyDetails, setSurveyDetails] = useState(null);
  const [stakeholders, setStakeholders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [newSurveyName, setNewSurveyName] = useState('');
  const [filters, setFilters] = useState({
    showGraph: true,
    internal: true,
    external: true,
  });
  const [surveyCounts, setSurveyCounts] = useState({ drafts: 0, previous: 0 });

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      // Use Promise.all to fetch both sets of data concurrently
      // const [resultsResponse, allSurveysResponse] = await Promise.all([
      //   axios.get(`${import.meta.env.VITE_API_URL}/api/surveys/results/latest`),
      //   axios.get(`${import.meta.env.VITE_API_URL}/api/surveys`)
      // ]);
      const [resultsResponse, allSurveysResponse] = await Promise.all([
        api.get('/api/surveys/results/latest'),
        api.get('/api/surveys')
      ]);

      // Process latest survey results
      setChartData(resultsResponse.data.chartData);
      setSurveyDetails(resultsResponse.data.surveyDetails);
      setStakeholders(resultsResponse.data.surveyDetails?.recipients || []);
      setNewSurveyName(resultsResponse.data.surveyDetails?.title || '');

      // Process all survey counts
      const allSurveys = allSurveysResponse.data;
      const drafts = allSurveys.filter(s => s.status === 'draft').length;
      const previous = allSurveys.filter(s => s.status === 'sent').length;
      setSurveyCounts({ drafts, previous });

    } catch (error) {
      console.error("Failed to fetch survey data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleDeleteStakeholder = async (recipientId) => {
    if (window.confirm('Are you sure you want to delete this stakeholder?')) {
      try {
        // await axios.delete(`${import.meta.env.VITE_API_URL}/api/surveys/recipients/${recipientId}`);
        await api.delete(`/api/surveys/recipients/${recipientId}`);
        fetchDashboardData(); // Refetch all data
      } catch (error) {
        console.error("Failed to delete stakeholder:", error);
        alert("Could not delete stakeholder.");
      }
    }
  };

  const handleDownloadChart = () => {
    if (chartRef.current === null) {
      return;
    }
    toPng(chartRef.current, { cacheBust: true })
      .then((dataUrl) => {
        const link = document.createElement('a');
        link.download = 'stakeholder-topic-ranking.png';
        link.href = dataUrl;
        link.click();
      })
      .catch((err) => {
        console.error(err);
      });
  };

  const handleResendSurvey = async (recipientId) => {
    try {
      // await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys/recipients/${recipientId}/resend`);
      await api.post(`/api/surveys/recipients/${recipientId}/resend`);
      alert('Survey reminder sent successfully!');
    } catch (error) {
      console.error('Failed to resend survey:', error);
      alert('Could not send reminder.');
    }
  };

  const handleRenameSurvey = async () => {
    if (!newSurveyName) return;
    try {
      // await axios.patch(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyDetails.id}/rename`, { newTitle: newSurveyName });
      await api.patch(`/api/surveys/${surveyDetails.id}/rename`, { newTitle: newSurveyName });
      setIsRenameDialogOpen(false);
      fetchDashboardData(); // Refetch all data
    } catch (error) {
      console.error('Failed to rename survey:', error);
      alert('Could not rename survey.');
    }
  };

  const handleFilterChange = (filterName) => {
    setFilters(prev => ({ ...prev, [filterName]: !prev[filterName] }));
  };

  const handleDownloadExcel = () => {
    const dataToExport = stakeholders.map(s => ({
      Name: s.name || 'N/A',
      Email: s.email,
      Category: s.category || 'N/A',
      Type: s.external || 'N/A',
      Status: s.isSubmitted ? 'Responded' : 'Awaiting',
      'Submission Date': s.isSubmitted ? new Date(s.submittedAt).toLocaleDateString() : 'N/A',
      Comment: s.comment || ''
    }));
    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Stakeholder Responses");
    XLSX.writeFile(workbook, "survey_responses.xlsx");
  };

  if (isLoading) return <div>Loading survey data...</div>;
  if (!surveyDetails) {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-bold">No active surveys found.</h1>
        <Button className="mt-4" onClick={() => navigate('/app/materiality-assessment')}>
          Create a New Survey
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ProgressStepper currentStep={1} currentSubStep={1.2} />
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Engage stakeholders</h1>
        <Button variant="outline" size="lg" onClick={() => navigate(`/app/report/finalize/${surveyDetails.id}`)}>
          <FileCheck className="h-4 w-4 mr-2" />
          Finalize & Start Report
        </Button>
      </div>


      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            <CardTitle>Stakeholder topic ranking</CardTitle>
            <Info className="h-4 w-4 text-gray-400" />
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="bg-green-50 text-green-800 border-green-200 hover:bg-green-100"
              onClick={() => navigate(`/app/surveys/${surveyDetails.id}`)}
            >
              <Eye className="h-4 w-4 mr-2" /> Current survey details
            </Button>
            <Button variant="outline" className="bg-green-50 text-green-800 border-green-200 hover:bg-green-100" onClick={handleDownloadChart}>
              <Download className="h-4 w-4 mr-2" /> Download chart
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap gap-4">
            <div className="p-4 rounded-lg bg-green-50 flex-1 min-w-[280px]">
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{surveyDetails.title}</h3>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setIsRenameDialogOpen(true)}><Pencil className="h-3 w-3" /></Button>
                </div>
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">Active</span>
              </div>
              <p className="text-sm text-gray-500 mb-4">Displaying latest active survey</p>
              <div className="flex gap-8 text-sm">
                <div>
                  <p className="font-bold">{surveyDetails.respondedCount}</p>
                  <p className="text-gray-500">Responded</p>
                </div>
                <div>
                  <p className="font-bold">{surveyDetails.participantCount}</p>
                  <p className="text-gray-500">Participants</p>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-green-50 flex-1 min-w-[280px]">
              <h3 className="font-semibold mb-2">All surveys</h3>
              <div className="flex justify-between items-end">
                <div className="flex gap-4 text-sm">
                  <div><span className="font-bold">{surveyCounts.drafts}</span> Drafts</div>
                  <div><span className="font-bold">{surveyCounts.previous}</span> Previous surveys</div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="bg-white" onClick={() => navigate('/app/materiality-assessment')}>
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create survey
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => navigate('/app/surveys/all')}>See all</Button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Checkbox id="show-graph" checked={filters.showGraph} onCheckedChange={() => handleFilterChange('showGraph')} />
              <label htmlFor="show-graph">Show graph</label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="internal-stakeholder" checked={filters.internal} onCheckedChange={() => handleFilterChange('internal')} />
              <label htmlFor="internal-stakeholder">Internal stakeholder</label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="external-stakeholder" checked={filters.external} onCheckedChange={() => handleFilterChange('external')} />
              <label htmlFor="external-stakeholder">External stakeholder</label>
            </div>
          </div>

          <div ref={chartRef}>
            <div className="flex justify-between text-sm text-gray-500 pl-[170px] pr-[30px]">
              <span>Less important</span>
              <span>More important</span>
            </div>
            <div className="w-full h-[350px]">
              {chartData.length > 0 ? (
                <ResponsiveContainer>
                  <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 14]} ticks={[0, 2, 4, 6, 8, 10, 12, 14]} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={160}
                      tickLine={false}
                      axisLine={false}
                      tick={<CustomYAxisTick />}
                      interval={0}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                    <Bar dataKey="value" barSize={25} fill="#3b82f6" radius={[0, 10, 10, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  No responses yet.
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Stakeholders</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input placeholder="Search stakeholder" className="pl-10" />
              </div>
              <Button variant="outline" onClick={() => navigate(`/app/create-survey/${surveyDetails.id}`)}>Add Stakeholder</Button>
              <Button variant="outline" onClick={handleDownloadExcel}>Download Info</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No</TableHead>
                <TableHead>Stakeholder Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Response Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stakeholders.map((stakeholder, index) => (
                <TableRow key={stakeholder.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{stakeholder.name || 'N/A'}</TableCell>
                  <TableCell>{stakeholder.category || 'N/A'}</TableCell>
                  <TableCell>{stakeholder.email}</TableCell>
                  <TableCell>
                    <span className={cn("px-2 py-1 rounded-full text-xs", stakeholder.isSubmitted ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800")}>
                      {stakeholder.isSubmitted ? 'Responded' : 'Awaiting'}
                    </span>
                  </TableCell>
                  <TableCell className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleResendSurvey(stakeholder.id)}>Send reminder <MessageSquare className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDeleteStakeholder(stakeholder.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Rename Survey Dialog */}
      <Dialog open={isRenameDialogOpen} onOpenChange={setIsRenameDialogOpen}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>Rename Survey</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">

              <Input id="name" value={newSurveyName} onChange={(e) => setNewSurveyName(e.target.value)} className="col-span-5" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" type="submit" onClick={handleRenameSurvey}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SurveyDashboardPage;
