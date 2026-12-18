/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { pdf } from '@react-pdf/renderer';
import { useTranslate } from "@/hooks/useTranslate";

import ReportPDFDocument from "@/components/layout/ReportPDFDocument";
import universalRaw from "@/data/universal.json";
import topicRaw from "@/data/new_topic.json";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Search, 
  FileText, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Eye, 
  Download, 
  PlusCircle,
  Calendar,
  Trash2,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import NewReportDialog from '@/components/common/NewReportDialog';
import { chargeForOutput } from '@/lib/credits';

const AllReportsPage = () => {
  const t = useTranslate();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [newReportOpen, setNewReportOpen] = useState(false);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/reports`);
        setReports(response.data);
      } catch (error) {
        console.error("Failed to fetch reports:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchReports();
  }, []);

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm(t('reports.alerts.delete_confirm'))) return;
    
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/reports/${reportId}`);
      setReports(reports.filter(r => r.id !== reportId));
    } catch (error) {
      alert(t('reports.alerts.delete_fail'));
    }
  };

  const handleDownloadPDF = async (reportId, reportName) => {
    if (!(await chargeForOutput({ refType: 'report', refId: reportId, format: 'pdf', t }))) return;
    try {
      setDownloadingId(reportId);
      const { data: fullReport } = await axios.get(`${import.meta.env.VITE_API_URL}/api/reports/${reportId}/full`);

      const blob = await pdf(
        <ReportPDFDocument 
          report={fullReport} 
          universalRaw={universalRaw} 
          topicRaw={topicRaw} 
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${reportName ? reportName.replace(/\s+/g, '_') : 'Sustainability_Report'}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      alert(t('reports.alerts.download_fail'));
    } finally {
      setDownloadingId(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 shadow-sm w-fit transition-colors">
            <CheckCircle2 className="h-3.5 w-3.5" /> {t('reports.status.approved')}
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/50 shadow-sm w-fit transition-colors">
            <AlertCircle className="h-3.5 w-3.5" /> {t('reports.status.revision')}
          </span>
        );
      case 'pending':
      case 'in_review':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50 shadow-sm w-fit transition-colors">
            <Clock className="h-3.5 w-3.5" /> {t('reports.status.review')}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-sm w-fit transition-colors">
            <FileText className="h-3.5 w-3.5" /> {t('reports.status.draft')}
          </span>
        );
    }
  };

  const filteredReports = reports.filter(report => 
    report.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    report.framework?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10 max-w-[1600px] mx-auto transition-colors duration-300">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-3">
            {t('reports.title')}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-2xl">
            {t('reports.subtitle')}
          </p>
        </div>
        <Button 
          className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white shadow-md shadow-blue-600/20 font-semibold rounded-xl h-11 px-6 transition-all group"
          onClick={() => setNewReportOpen(true)}
        >
          <PlusCircle className="h-5 w-5 mr-2" />
          {t('reports.create_button')}
        </Button>
      </div>
      <NewReportDialog open={newReportOpen} onOpenChange={setNewReportOpen} />

      {/* Main Table Card */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden bg-white dark:bg-slate-900 transition-colors">
        
        {/* Table Toolbar */}
        <div className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors">
          <div className="flex items-center gap-2 px-2">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{t('reports.table.title')}</h2>
            <span className="bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-400 text-xs font-bold px-2.5 py-0.5 rounded-full transition-colors">
              {filteredReports.length}
            </span>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <Input 
              placeholder={t('reports.table.search_placeholder')} 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-10 w-full shadow-sm transition-colors" 
            />
          </div>
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-slate-900/50 transition-colors">
                <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs w-[30%]">{t('reports.table.columns.name')}</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">{t('reports.table.columns.framework')}</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">{t('reports.table.columns.period')}</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">{t('reports.table.columns.status')}</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">Evidence</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs text-right pr-6">{t('reports.table.columns.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, index) => (
                    <TableRow key={index} className="animate-pulse border-slate-100 dark:border-slate-800">
                      <TableCell><div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-700 rounded-md"></div></TableCell>
                      <TableCell><div className="h-5 w-16 bg-slate-200 dark:bg-slate-700 rounded-md"></div></TableCell>
                      <TableCell><div className="h-5 w-32 bg-slate-100 dark:bg-slate-800 rounded-md"></div></TableCell>
                      <TableCell><div className="h-6 w-24 bg-slate-200 dark:bg-slate-700 rounded-full"></div></TableCell>
                      <TableCell><div className="h-6 w-20 bg-slate-100 dark:bg-slate-800 rounded-full"></div></TableCell>
                      <TableCell><div className="h-8 w-28 bg-slate-100 dark:bg-slate-800 rounded-lg ml-auto"></div></TableCell>
                    </TableRow>
                  ))
                ) : filteredReports.length > 0 ? (
                  filteredReports.map((report) => (
                    <TableRow key={report.id} className="border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors group">
                      
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 dark:text-slate-200 text-sm">{report.name || t('reports.table.untitled')}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                            {t('reports.table.generated')}: {formatDate(report.createdAt)}
                          </span>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <span className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/50 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider transition-colors">
                          {report.framework || "N/A"}
                        </span>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 font-medium">
                          <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                          {formatDate(report.periodFrom)} - {formatDate(report.periodTo)}
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        {renderStatusBadge(report.validationStatus || report.status)}
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {report.responses?.some(r => r.evidenceUrls?.length > 0) ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold transition-colors">
                              <FileText className="h-3 w-3" />
                              {report.responses.reduce((acc, r) => acc + (r.evidenceUrls?.length || 0), 0)} Files
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 text-[10px]">No Evidence</span>
                          )}
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-right pr-4">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg font-semibold transition-colors" 
                            onClick={() => navigate(`/app/report/${report.id}/preview`)}
                          >
                            <Eye className="h-4 w-4 mr-1.5" /> View
                          </Button>
                          
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            onClick={() => handleDownloadPDF(report.id, report.name)}
                            disabled={downloadingId === report.id}
                          >
                            {downloadingId === report.id ? (
                              <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </Button>

                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                            onClick={() => handleDeleteReport(report.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>

                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan="6" className="text-center py-20">
                      <div className="flex flex-col items-center justify-center">
                        <div className="h-16 w-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 border border-slate-100 dark:border-slate-700 transition-colors">
                          <FileText className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">{t('reports.table.empty.title')}</h3>
                        <p className="text-slate-500 dark:text-slate-400 max-w-sm mt-1 mb-6">
                          {searchQuery ? t('reports.table.empty.search_desc') : t('reports.table.empty.initial_desc')}
                        </p>
                        {!searchQuery && (
                          <Button className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl shadow-md transition-colors" onClick={() => setNewReportOpen(true)}>
                            <PlusCircle className="h-4 w-4 mr-2" /> {t('reports.table.empty.cta')}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AllReportsPage;