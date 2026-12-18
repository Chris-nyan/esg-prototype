/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toPng } from 'html-to-image';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Download, PlusCircle, Eye, Search, MessageSquare, Trash2, Info, Pencil, BarChart3, Users, CheckCircle2, FileText, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslate } from "@/hooks/useTranslate";
import { chargeForOutput } from '@/lib/credits';

// --- Premium Chart Customizations (Light & Dark Mode Support) ---
const CustomYAxisTick = ({ x, y, payload }) => {
  const topicName = payload.value;
  if (!topicName || typeof topicName !== 'string') return null;
  
  const topicNameParts = topicName.split(' ');
  const firstLine = topicNameParts.slice(0, 3).join(' ');
  const secondLine = topicNameParts.slice(3).join(' ');
  
  return (
    <g transform={`translate(${x},${y})`}>
      <foreignObject x={-175} y={-22} width="165" height="44">
        <div className="w-full h-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm rounded-lg flex items-center gap-3 text-left overflow-hidden transition-colors">
          <div className="flex items-center justify-center h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-900 text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0 transition-colors">
            {payload.index + 1}
          </div>
          <div className="text-[10px] sm:text-xs font-medium leading-tight text-slate-700 dark:text-slate-300 truncate whitespace-normal transition-colors">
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
      <div className="bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-sm border border-slate-800 text-white p-3 rounded-xl shadow-xl z-50">
        <p className="font-bold text-sm mb-1">{`${label}`}</p>
        {payload.map(pld => (
          <div key={pld.dataKey} className="flex items-center gap-2 text-sm text-blue-200 dark:text-blue-300">
            <div className="h-2 w-2 rounded-full bg-blue-500"></div>
            <span>{pld.name}: <strong className="text-white ml-1">{pld.value.toFixed(1)}</strong></span>
          </div>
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
  const t = useTranslate();
  const [isProfileChangedDialogOpen, setIsProfileChangedDialogOpen] = useState(false);
  const [filters, setFilters] = useState({
    showGraph: true,
    internal: true,
    external: true,
  });
  const [surveyCounts, setSurveyCounts] = useState({ drafts: 0, previous: 0 });

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const [resultsResponse, allSurveysResponse] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL}/api/surveys/results/latest`),
        axios.get(`${import.meta.env.VITE_API_URL}/api/surveys`)
      ]);

      setChartData(resultsResponse.data.chartData);
      setSurveyDetails(resultsResponse.data.surveyDetails);
      setStakeholders(resultsResponse.data.surveyDetails?.recipients || []);
      setNewSurveyName(resultsResponse.data.surveyDetails?.title || '');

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
    if (window.confirm(t("dashboard.alerts.delete_confirm"))) {
        try {
            await axios.delete(`${import.meta.env.VITE_API_URL}/api/surveys/recipients/${recipientId}`);
            fetchDashboardData();
        } catch (error) {
            console.error("Failed to delete stakeholder:", error);
            alert("Could not delete stakeholder.");
        }
    }
  };

  const handleDownloadChart = () => {
    if (chartRef.current === null) return;
    toPng(chartRef.current, { cacheBust: true, backgroundColor: '#ffffff' })
      .then((dataUrl) => {
        const link = document.createElement('a');
        link.download = 'stakeholder-topic-ranking.png';
        link.href = dataUrl;
        link.click();
      })
      .catch((err) => console.error(err));
  };

  const handleResendSurvey = async (recipientId) => {
    try {
        await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys/recipients/${recipientId}/resend`);
        alert('Survey reminder sent successfully!');
    } catch (error) {
        console.error('Failed to resend survey:', error);
        alert('Could not send reminder.');
    }
  };

  const handleRenameSurvey = async () => {
    if (!newSurveyName) return;
    try {
        await axios.patch(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyDetails.id}/rename`, { newTitle: newSurveyName });
        setIsRenameDialogOpen(false);
        fetchDashboardData();
    } catch (error) {
        console.error('Failed to rename survey:', error);
        alert('Could not rename survey.');
    }
  };

  const handleFilterChange = (filterName) => {
    setFilters(prev => ({ ...prev, [filterName]: !prev[filterName] }));
  };
  
  const handleDownloadExcel = async () => {
    if (surveyDetails?.id && !(await chargeForOutput({ refType: 'survey', refId: surveyDetails.id, format: 'xlsx', t }))) return;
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

  if (isLoading) return (
    <div className="flex h-[400px] items-center justify-center text-slate-500 dark:text-slate-400 font-medium">
      <div className="animate-pulse flex items-center gap-2">
        <div className="h-4 w-4 bg-blue-500 dark:bg-blue-400 rounded-full animate-bounce"></div>
        {t("dashboard.loading") || "Loading dashboard..."}
      </div>
    </div>
  );

  if (!surveyDetails) {
    return (
        <div className="flex flex-col items-center justify-center h-[60vh] text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm transition-colors duration-300">
            <FileText className="h-16 w-16 text-slate-300 dark:text-slate-700 mb-4" />
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t("dashboard.empty_state.title") || "No Surveys Found"}</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 mb-6 max-w-sm">{t("dashboard.empty_state.description") || "Start by creating a materiality assessment to gather stakeholder feedback."}</p>
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white shadow-md" onClick={() => navigate('/app/materiality-assessment')}>
                <PlusCircle className="mr-2 h-5 w-5" /> {t("dashboard.empty_state.cta") || "Create Survey"}
            </Button>
        </div>
    )
  }

  return (
    <div className="space-y-8 pb-10 transition-colors duration-300">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">{t("dashboard.title") || "Survey Dashboard"}</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">{t("dashboard.subtitle") || "Manage and analyze your active assessments."}</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold transition-colors" onClick={() => navigate('/app/surveys/all')}>
            {t("dashboard.buttons.view_all") || "View All Surveys"}
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white shadow-md shadow-blue-600/20 font-semibold transition-colors" onClick={() => navigate('/app/materiality-assessment')}>
            <PlusCircle className="mr-2 h-4 w-4" /> {t("dashboard.buttons.new_survey") || "New Survey"}
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Active Survey Card */}
        <Card className="md:col-span-2 border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-900/10 shadow-sm rounded-2xl overflow-hidden relative transition-colors">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-600 dark:bg-blue-500"></div>
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <span className="flex h-2.5 w-2.5 rounded-full bg-blue-600 dark:bg-blue-400 ring-4 ring-blue-100 dark:ring-blue-900/50"></span>
                  <span className="text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">{t("dashboard.status.active") || "Active"}</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{surveyDetails.title}</h3>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full transition-colors" onClick={() => setIsRenameDialogOpen(true)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <Button variant="outline" size="sm" className="bg-white dark:bg-slate-800 border-blue-200 dark:border-slate-700 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 font-medium transition-colors" onClick={() => navigate(`/app/surveys/${surveyDetails.id}`)}>
                <Eye className="h-4 w-4 mr-2" /> {t("dashboard.buttons.view_all") || "View Survey"}
              </Button>
            </div>
            
            <div className="flex items-center gap-8 md:gap-16">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm transition-colors">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">{surveyDetails.respondedCount}</p>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{t("dashboard.metrics.responses") || "Responses"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shadow-sm transition-colors">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">{surveyDetails.participantCount}</p>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{t("dashboard.metrics.participants") || "Participants"}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Global Stats Card */}
        <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm rounded-2xl flex flex-col justify-center transition-colors">
          <CardContent className="p-6 space-y-6">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">{t("dashboard.metrics.drafts") || "Drafts"}</p>
              <div className="flex items-end gap-2">
                <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{surveyCounts.drafts}</p>
                <p className="text-sm text-slate-400 dark:text-slate-500 mb-1">{t("dashboard.metrics.drafts_desc") || "In progress"}</p>
              </div>
            </div>
            <div className="h-px w-full bg-slate-100 dark:bg-slate-800 transition-colors"></div>
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">{t("dashboard.metrics.previous") || "Completed"}</p>
              <div className="flex items-end gap-2">
                <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{surveyCounts.previous}</p>
                <p className="text-sm text-slate-400 dark:text-slate-500 mb-1">{t("dashboard.metrics.previous_desc") || "Sent surveys"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Chart Section */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden transition-colors">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400 transition-colors">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg dark:text-slate-100">{t("dashboard.metrics.previous_desc") || "Topic Rankings"}</CardTitle>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t("dashboard.chart.subtitle") || "Based on stakeholder responses"}</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            
            {/* Clean Filter Pills */}
            <div className="flex items-center bg-slate-50 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800 transition-colors">
              <label className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium cursor-pointer transition-colors", 
                filters.internal ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              )}>
                <Checkbox id="internal" checked={filters.internal} onCheckedChange={() => handleFilterChange('internal')} className="hidden" />
                Internal
              </label>
              <label className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium cursor-pointer transition-colors", 
                filters.external ? "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              )}>
                <Checkbox id="external" checked={filters.external} onCheckedChange={() => handleFilterChange('external')} className="hidden" />
                External
              </label>
            </div>

            <Button variant="outline" className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all font-semibold" onClick={handleDownloadChart}>
              <Download className="h-4 w-4 mr-2" /> {t("dashboard.buttons.export_chart") || "Export Chart"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6 bg-white dark:bg-slate-900 transition-colors">
          <div ref={chartRef} className="bg-white dark:bg-slate-900 pt-2 pb-6 px-4 transition-colors">
            <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 pl-[185px] pr-[30px] mb-4">
              <span>{t("dashboard.chart.low") || "Low Impact"}</span>
              <span>{t("dashboard.chart.high") || "High Impact"}</span>
            </div>
            <div className="w-full h-[450px]">
              {chartData.length > 0 ? (
                <ResponsiveContainer>
                  <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#475569" opacity={0.3} />
                    <XAxis type="number" domain={[0, 14]} ticks={[0, 2, 4, 6, 8, 10, 12, 14]} axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={180}
                      tickLine={false}
                      axisLine={false}
                      tick={<CustomYAxisTick />}
                      interval={0}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }} />
                    <Bar dataKey="value" barSize={32} fill="#3B82F6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-600 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-xl transition-colors">
                  <BarChart3 className="h-10 w-10 mb-2 opacity-20" />
                  <p className="font-medium">{t("dashboard.chart.empty") || "No data to display."}</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stakeholders Table Section */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden transition-colors">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-5 transition-colors">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
            <div>
              <CardTitle className="text-lg flex items-center gap-2 dark:text-slate-100">
                {t("dashboard.table.title") || "Stakeholder Directory"} 
                <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs py-0.5 px-2 rounded-full transition-colors">{stakeholders.length}</span>
              </CardTitle>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                <Input placeholder={t("dashboard.table.search") || "Search emails..."} className="pl-9 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-200 focus-visible:ring-blue-600 rounded-lg h-9 transition-colors" />
              </div>
              <Button variant="outline" size="sm" className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 h-9 transition-colors" onClick={() => navigate(`/app/create-survey/${surveyDetails.id}`)}>
                <PlusCircle className="mr-2 h-4 w-4" /> {t("dashboard.buttons.add_participant") || "Add User"}
              </Button>
              <Button variant="outline" size="sm" className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 h-9 transition-colors" onClick={handleDownloadExcel}>
                <Download className="mr-2 h-4 w-4" /> {t("dashboard.buttons.export_csv") || "Export CSV"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <div className="overflow-x-auto bg-white dark:bg-slate-900 transition-colors">
          <Table>
            <TableHeader className="bg-slate-50/80 dark:bg-slate-800/50 transition-colors">
              <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-transparent">
                <TableHead className="w-[60px] font-semibold text-slate-600 dark:text-slate-400">{t("dashboard.table.columns.no") || "No"}</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-400">{t("dashboard.table.columns.name") || "Name"}</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-400">{t("dashboard.table.columns.category") || "Category"}</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-400">{t("dashboard.table.columns.email") || "Email"}</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-400">{t("dashboard.table.columns.status") || "Status"}</TableHead>
                <TableHead className="text-right font-semibold text-slate-600 dark:text-slate-400 pr-6">{t("dashboard.table.columns.actions") || "Actions"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stakeholders.map((stakeholder, index) => (
                <TableRow key={stakeholder.id} className="border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                  <TableCell className="font-medium text-slate-500 dark:text-slate-400">{index + 1}</TableCell>
                  <TableCell className="font-medium text-slate-900 dark:text-slate-200">{stakeholder.name || 'N/A'}</TableCell>
                  <TableCell className="text-slate-600 dark:text-slate-400">{stakeholder.category || 'N/A'}</TableCell>
                  <TableCell className="text-slate-600 dark:text-slate-400">{stakeholder.email}</TableCell>
                  <TableCell>
                    <span className={cn(
                      "px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider border", 
                      stakeholder.isSubmitted 
                        ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50" 
                        : "bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50"
                    )}>
                      {stakeholder.isSubmitted ? 'Responded' : 'Awaiting'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right pr-4">
                    <div className="flex justify-end gap-2">
                      {!stakeholder.isSubmitted && (
                        <Button variant="ghost" size="sm" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 font-medium transition-colors" onClick={() => handleResendSurvey(stakeholder.id)}>
                          Remind <MessageSquare className="ml-1.5 h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors" onClick={() => handleDeleteStakeholder(stakeholder.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {stakeholders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500 dark:text-slate-400">
                    {t("dashboard.table.empty") || "No stakeholders added yet."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Premium CTA Banner for Report Generation */}
      <Card className="border-0 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-800 text-white shadow-xl shadow-blue-900/10 rounded-2xl overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-indigo-400 opacity-20 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2"></div>
        
        <CardContent className="flex flex-col md:flex-row justify-between items-center py-8 px-8 md:px-10 relative z-10 gap-6">
          <div className="flex items-center gap-5">
            <div className="h-14 w-14 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0">
              <FileText className="h-7 w-7 text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-1">{t("dashboard.cta.title") || "Generate ESG Report"}</h3>
              <p className="text-blue-100 font-medium max-w-lg">
                {t("dashboard.cta.description") || "Compile the stakeholder data into your final compliance documents."}
              </p>
            </div>
          </div>
          <Button 
            size="lg" 
            className="bg-white text-blue-700 hover:bg-blue-50 hover:text-blue-800 shadow-lg font-bold rounded-xl px-8 h-12 w-full md:w-auto transition-transform hover:scale-105"
            onClick={() => setIsProfileChangedDialogOpen(true)}
          >
            {t("dashboard.buttons.start_report") || "Start Report"} <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </CardContent>
      </Card>

      {/* Modals - Refined Styling */}
      <Dialog open={isRenameDialogOpen} onOpenChange={setIsRenameDialogOpen}>
        <DialogContent className="bg-white dark:bg-slate-900 rounded-2xl border-slate-200 dark:border-slate-800 shadow-xl max-w-md transition-colors">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900 dark:text-slate-100">{t("dashboard.dialogs.rename_title") || "Rename Survey"}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{t("dashboard.dialogs.survey_title") || "Survey Title"}</label>
            <Input 
              value={newSurveyName} 
              onChange={(e) => setNewSurveyName(e.target.value)} 
              className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 rounded-xl transition-colors"
              placeholder="e.g., Q1 2025 Assessment"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold rounded-xl transition-colors" onClick={() => setIsRenameDialogOpen(false)}>{t("dashboard.buttons.cancel") || "Cancel"}</Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl" onClick={handleRenameSurvey}>{t("dashboard.buttons.save") || "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isProfileChangedDialogOpen} onOpenChange={setIsProfileChangedDialogOpen}>
        <DialogContent className="bg-white dark:bg-slate-900 max-w-md rounded-2xl border-slate-200 dark:border-slate-800 shadow-xl p-6 transition-colors">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="h-14 w-14 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mb-2 transition-colors">
              <Info className="h-7 w-7 text-amber-600 dark:text-amber-400" />
            </div>
            <DialogTitle className="text-xl font-bold text-slate-900 dark:text-slate-100">
             {t("dashboard.dialogs.profile_changed_title") || "Notice"}
            </DialogTitle>
            <div className="text-slate-500 dark:text-slate-400 font-medium">
              {t("dashboard.dialogs.profile_changed_desc") || "Proceed to report workflow generation based on this survey's responses."}
            </div>
          </div>
          <DialogFooter className="mt-8 flex flex-col sm:flex-row w-full gap-3">
            <Button variant="outline" className="w-full border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold rounded-xl h-11 transition-colors" onClick={() => {
              setIsProfileChangedDialogOpen(false);
              navigate(`/app/report/${surveyDetails.id}`);
            }}>
              {t("dashboard.buttons.proceed_report") || "Continue to Report"}
            </Button>
            <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl h-11" onClick={() => {
              setIsProfileChangedDialogOpen(false);
              navigate('/app/materiality-assessment');
            }}>
              {t("dashboard.buttons.new_assessment") || "Create New"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default SurveyDashboardPage;