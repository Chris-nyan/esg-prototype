import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  ArrowLeft, Building2, Users, FileText, 
  BarChart3, Loader2, Mail, Calendar, Activity,
  Eye, Download // 🔥 ADDED ICONS HERE
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import CompanyBillingCard from "./CompanyBillingCard";
import CompanyLogoUploader from "@/components/common/CompanyLogoUploader";

const CompanyDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/companies/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setCompany(res.data);
      } catch (err) {
        console.error(err);
        alert("Failed to load company details");
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id, reloadKey]);

  // 🔥 Navigate to the report preview page
  const handleViewReport = (reportId) => {
    navigate(`/admin/report/${reportId}/preview`);
  };

  // 🔥 Open the report preview in a new tab (you can print/save as PDF from there)
  const handleDownloadReport = (reportId) => {
    window.open(`/admin/report/${reportId}/preview`, '_blank');
  };

  if (loading) {
    return <div className="h-[60vh] flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  }

  if (!company) return <div className="p-8 text-slate-500">Company not found.</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 text-left pb-12">
      
      {/* Header */}
      <div className="flex flex-col gap-4">
        <Button variant="ghost" className="w-fit -ml-2 text-slate-500 hover:text-slate-900 dark:hover:text-white" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Companies
        </Button>
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center shadow-sm">
            <Building2 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{company.name}</h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Joined {new Date(company.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl"><Users className="h-6 w-6" /></div>
            <div>
              <p className="text-sm font-semibold text-slate-500">Total Users</p>
              <h3 className="text-2xl font-bold dark:text-slate-100">{company.users.length}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-xl"><FileText className="h-6 w-6" /></div>
            <div>
              <p className="text-sm font-semibold text-slate-500">Reports Generated</p>
              <h3 className="text-2xl font-bold dark:text-slate-100">{company.reports.length}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-xl"><BarChart3 className="h-6 w-6" /></div>
            <div>
              <p className="text-sm font-semibold text-slate-500">Frameworks</p>
              <h3 className="text-lg font-bold dark:text-slate-100">{company.frameworksUsed.join(', ') || "None"}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-xl"><Activity className="h-6 w-6" /></div>
            <div>
              <p className="text-sm font-semibold text-slate-500">AI Usage</p>
              <h3 className="text-lg font-bold dark:text-slate-100">{company.aiUsage}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Two Column Layout */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
        <CardContent className="p-6">
          <CompanyLogoUploader
            basePath={`/api/admin/companies/${company.id}`}
            logoUrl={company.logoUrl}
            onChange={(url) => setCompany(prev => ({ ...prev, logoUrl: url }))}
          />
        </CardContent>
      </Card>

      <CompanyBillingCard company={company} onChanged={() => setReloadKey(k => k + 1)} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Reports Table */}
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-lg dark:text-slate-100">Recent Reports</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {company.reports.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-[#111827] text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-4 pl-6">Report Name</th>
                      <th className="p-4">Framework</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right pr-6">Actions</th> {/* 🔥 NEW COLUMN */}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {company.reports.map(report => (
                      <tr key={report.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="p-4 pl-6 font-semibold text-slate-900 dark:text-slate-100">{report.name}</td>
                        <td className="p-4 text-sm font-medium text-slate-500 dark:text-slate-400 uppercase">{report.framework}</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border ${
                            report.status === 'completed' || report.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50' 
                              : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50'
                          }`}>
                            {report.status}
                          </span>
                        </td>
                        {/* 🔥 ACTION BUTTONS */}
                        <td className="p-4 text-right pr-4">
                          <div className="flex justify-end gap-2">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              title="View Report"
                              className="text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors" 
                              onClick={() => handleViewReport(report.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              title="Download Report"
                              className="text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors" 
                              onClick={() => handleDownloadReport(report.id)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500">No reports generated yet.</div>
            )}
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800">
            <CardTitle className="text-lg dark:text-slate-100">Registered Users</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {company.users.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-[#111827] text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-4 pl-6">Email</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {company.users.map(user => (
                      <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="p-4 pl-6 flex items-center gap-3 font-medium text-slate-900 dark:text-slate-100">
                          <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                            <Mail className="h-4 w-4 text-slate-400" />
                          </div>
                          {user.email}
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md border bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                            {user.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-4 text-sm font-medium text-slate-500 dark:text-slate-400">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500">No users found.</div>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
};

export default CompanyDetailsPage;