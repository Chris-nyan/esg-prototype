import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { pdf } from '@react-pdf/renderer';

// Import your PDF generator and data sources
import ReportPDFDocument from "@/components/layout/ReportPDFDocument";
import universalRaw from "@/data/universal.json";
import topicRaw from "@/data/topic.json";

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
  FolderOpen,
  Calendar,
  Trash2,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';

const AllReportsPage = () => {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [downloadingId, setDownloadingId] = useState(null); // Track which report is downloading

  useEffect(() => {
    // Fetch all reports from your database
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
    if (!window.confirm("Are you sure you want to delete this report? This cannot be undone.")) return;
    
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/reports/${reportId}`);
      setReports(reports.filter(r => r.id !== reportId));
    } catch (error) {
      console.error("Failed to delete report:", error);
      alert("Could not delete the report.");
    }
  };

  // --- NEW DYNAMIC DOWNLOAD LOGIC ---
  const handleDownloadPDF = async (reportId, reportName) => {
    try {
      setDownloadingId(reportId);

      // 1. Fetch the FULL report data (including responses) needed for the PDF
      const { data: fullReport } = await axios.get(`${import.meta.env.VITE_API_URL}/api/reports/${reportId}/full`);

      // 2. Generate the PDF as a Blob in the background
      const blob = await pdf(
        <ReportPDFDocument 
          report={fullReport} 
          universalRaw={universalRaw} 
          topicRaw={topicRaw} 
        />
      ).toBlob();

      // 3. Create a temporary link and trigger the browser download
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${reportName ? reportName.replace(/\s+/g, '_') : 'Sustainability_Report'}.pdf`;
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

    } catch (error) {
      console.error("Failed to generate PDF:", error);
      alert("An error occurred while generating the PDF. Please try again.");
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
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm w-fit">
            <CheckCircle2 className="h-3.5 w-3.5" /> Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-red-50 text-red-700 border border-red-200 shadow-sm w-fit">
            <AlertCircle className="h-3.5 w-3.5" /> Needs Revision
          </span>
        );
      case 'pending':
      case 'in_review':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200 shadow-sm w-fit">
            <Clock className="h-3.5 w-3.5" /> In Review
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 shadow-sm w-fit">
            <FileText className="h-3.5 w-3.5" /> Draft / Local
          </span>
        );
    }
  };

  const filteredReports = reports.filter(report => 
    report.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    report.framework?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10 max-w-[1600px] mx-auto">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            {/* <FolderOpen className="h-8 w-8 text-blue-600" /> */}
            Report Library
          </h1>
          <p className="text-slate-500 mt-2 max-w-2xl">
            View, download, and track the validation status of all your generated sustainability reports.
          </p>
        </div>
        <Button 
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 font-semibold rounded-xl h-11 px-6 transition-all group"
          onClick={() => navigate('/app/materiality-assessment')}
        >
          <PlusCircle className="h-5 w-5 mr-2" />
          Create New Report
        </Button>
      </div>

      {/* Main Table Card */}
      <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
        
        {/* Table Toolbar */}
        <div className="bg-slate-50/80 border-b border-slate-100 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 px-2">
            <h2 className="text-lg font-bold text-slate-800">All Reports</h2>
            <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {filteredReports.length}
            </span>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search by report name or framework..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-white border-slate-200 focus-visible:ring-blue-600 rounded-xl h-10 w-full shadow-sm" 
            />
          </div>
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="border-slate-200 hover:bg-slate-50">
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs w-[30%]">Report Name</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs">Framework</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs">Reporting Period</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs">Validation Status</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              
              <TableBody>
                {isLoading ? (
                  // Skeleton Loading State
                  Array.from({ length: 4 }).map((_, index) => (
                    <TableRow key={index} className="animate-pulse">
                      <TableCell><div className="h-5 w-3/4 bg-slate-200 rounded-md"></div></TableCell>
                      <TableCell><div className="h-5 w-16 bg-slate-200 rounded-md"></div></TableCell>
                      <TableCell><div className="h-5 w-32 bg-slate-100 rounded-md"></div></TableCell>
                      <TableCell><div className="h-6 w-24 bg-slate-200 rounded-full"></div></TableCell>
                      <TableCell><div className="h-8 w-28 bg-slate-100 rounded-lg ml-auto"></div></TableCell>
                    </TableRow>
                  ))
                ) : filteredReports.length > 0 ? (
                  filteredReports.map((report) => (
                    <TableRow key={report.id} className="border-slate-100 hover:bg-slate-50/50 transition-colors group">
                      
                      {/* Name & Generation Date */}
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 text-sm">{report.name || "Untitled Report"}</span>
                          <span className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                            Generated: {formatDate(report.createdAt)}
                          </span>
                        </div>
                      </TableCell>
                      
                      {/* Framework Badge */}
                      <TableCell>
                        <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider">
                          {report.framework || "N/A"}
                        </span>
                      </TableCell>
                      
                      {/* Period */}
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-sm text-slate-600 font-medium">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formatDate(report.periodFrom)} - {formatDate(report.periodTo)}
                        </div>
                      </TableCell>
                      
                      {/* Status */}
                      <TableCell>
                        {renderStatusBadge(report.validationStatus || report.status)}
                      </TableCell>
                      
                      {/* Actions */}
                      <TableCell className="text-right pr-4">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg font-semibold transition-colors" 
                            onClick={() => navigate(`/app/report/${report.id}/preview`)}
                          >
                            <Eye className="h-4 w-4 mr-1.5" /> View
                          </Button>
                          
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Download PDF"
                            onClick={() => handleDownloadPDF(report.id, report.name)}
                            disabled={downloadingId === report.id}
                          >
                            {downloadingId === report.id ? (
                              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </Button>

                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Report"
                            onClick={() => handleDeleteReport(report.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>

                    </TableRow>
                  ))
                ) : (
                  // Empty State
                  <TableRow>
                    <TableCell colSpan="5" className="text-center py-20">
                      <div className="flex flex-col items-center justify-center">
                        <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-slate-100">
                          <FileText className="h-8 w-8 text-slate-300" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">No Reports Found</h3>
                        <p className="text-slate-500 max-w-sm mt-1 mb-6">
                          {searchQuery ? "No reports match your current search query." : "You haven't generated any final reports yet."}
                        </p>
                        {!searchQuery && (
                          <Button className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md" onClick={() => navigate('/app/materiality-assessment')}>
                            <PlusCircle className="h-4 w-4 mr-2" /> Start First Report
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