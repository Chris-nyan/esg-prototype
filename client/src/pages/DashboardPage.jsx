/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  FileText, Users, Database, AlertCircle, 
  CheckCircle2, Clock, ArrowRight, 
  UploadCloud, Globe2, TrendingUp, ShieldCheck,
  Activity, Loader2, Shield 
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, CartesianGrid, XAxis, YAxis, Bar } from 'recharts';
import { cn } from "@/lib/utils";

// Updated to look good in both light and dark modes
const PIE_COLORS = ['#3B82F6', '#475569'];

const DashboardPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  
  const [data, setData] = useState({
    stats: { activeReports: 0, dataPoints: 0, complianceScore: "0%", pendingSurveys: 0 },
    stakeholderData: [{ name: 'Responded', value: 0 }, { name: 'Pending', value: 0 }],
    frameworkProgress: { gri: { percentage: 0, completed: 0, total: 0 }, sasb: { percentage: 0, completed: 0, total: 0 } },
    activeReports: [],
    recentActivity: [],
    trendData: []
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(false);
        const baseUrl = import.meta.env.VITE_API_URL.replace(/\/$/, "");
        
        const res = await axios.get(`${baseUrl}/api/reports/dashboard/summary`);
        if (res.data) {
           setData(res.data);
        }
      } catch (err) {
        console.error("Failed to load real dashboard data:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600 dark:text-blue-400 mb-4" />
        <p className="text-slate-500 dark:text-slate-400 font-medium">Loading ESG Command Center...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-center px-4">
        <AlertCircle className="h-12 w-12 text-red-500 dark:text-red-400 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">Connection Error</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-md">We couldn't connect to the dashboard API. Please ensure your backend server is running.</p>
        <Button onClick={() => window.location.reload()} className="dark:bg-slate-100 dark:text-slate-900">Try Again</Button>
      </div>
    );
  }

  const { stats, stakeholderData, activeReports, recentActivity, frameworkProgress, trendData } = data;
  const totalStakeholders = stakeholderData.reduce((acc, curr) => acc + curr.value, 0);
  const responseRate = totalStakeholders === 0 ? 0 : Math.round((stakeholderData[0].value / totalStakeholders) * 100);

  return (
    <div className="space-y-8 pb-12 max-w-7xl mx-auto font-sans text-left transition-colors duration-300">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-300">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">ESG Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-base">Track your reporting progress, compliance status, and data collection.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => navigate('/app/data-extraction')} className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-950 font-bold rounded-xl h-11 px-6 shadow-sm transition-colors">
            <UploadCloud className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" /> Upload Data
          </Button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-600 transition-colors">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl"><FileText className="h-6 w-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Active Reports</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{stats.activeReports}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 hover:border-emerald-300 dark:hover:border-emerald-600 transition-colors">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl"><ShieldCheck className="h-6 w-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Avg Compliance</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{stats.complianceScore}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 hover:border-purple-300 dark:hover:border-purple-600 transition-colors">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-4 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl"><Database className="h-6 w-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Data Extracted</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{stats.dataPoints}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 hover:border-amber-300 dark:hover:border-amber-600 transition-colors">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-4 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl"><Users className="h-6 w-6" /></div>
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Pending Surveys</p>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{stats.pendingSurveys}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        <Card className="xl:col-span-2 border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 flex flex-col transition-colors">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 p-6 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">Metrics Collection Trend</CardTitle>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Data points gathered per framework</p>
            </div>
            <div className="flex items-center gap-4 text-sm font-semibold dark:text-slate-300">
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-blue-600"></span> GRI</div>
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-indigo-400"></span> SASB</div>
            </div>
          </CardHeader>
          <CardContent className="p-6 flex-1 min-h-[300px]">
            {trendData && trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#475569" opacity={0.3} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} />
                  <Tooltip 
                    cursor={{fill: 'rgba(148, 163, 184, 0.1)'}} 
                    contentStyle={{borderRadius: '12px', border: 'none', backgroundColor: '#1E293B', color: '#F8FAFC', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)'}} 
                  />
                  <Bar dataKey="gri" name="GRI Metrics" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={24} />
                  <Bar dataKey="sasb" name="SASB Metrics" fill="#818CF8" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400 dark:text-slate-500 italic text-sm">No trend data available yet.</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 flex flex-col transition-colors">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 p-6">
            <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">Survey Engagement</CardTitle>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Materiality stakeholder responses</p>
          </CardHeader>
          <CardContent className="p-6 flex-1 flex flex-col items-center justify-center relative">
            <div className="h-[200px] w-[200px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stakeholderData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={2} dataKey="value" stroke="none">
                    {stakeholderData.map((entry, index) => <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{borderRadius: '8px', border: 'none', backgroundColor: '#1E293B', color: '#F8FAFC', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)'}} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">{responseRate}%</span>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Response</span>
              </div>
            </div>
            <div className="flex w-full justify-between px-4 mt-6">
              <div className="text-center">
                <p className="text-xl font-bold text-blue-600 dark:text-blue-400">{stakeholderData[0]?.value || 0}</p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Responded</p>
              </div>
              <div className="w-px h-10 bg-slate-200 dark:bg-slate-700"></div>
              <div className="text-center">
                <p className="text-xl font-bold text-slate-400 dark:text-slate-500">{stakeholderData[1]?.value || 0}</p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* LOWER ROW: PROGRESS & AUDIT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 transition-colors">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 p-5">
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">Framework Progress Overview</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-8">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200"><Globe2 className="h-5 w-5 text-blue-600 dark:text-blue-400" /> GRI</div>
                <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{frameworkProgress.gri.percentage}%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 mb-2">
                <div className="bg-blue-600 dark:bg-blue-500 h-2.5 rounded-full" style={{ width: `${frameworkProgress.gri.percentage}%` }}></div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{frameworkProgress.gri.completed} / {frameworkProgress.gri.total} Disclosures</p>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200"><TrendingUp className="h-5 w-5 text-indigo-500 dark:text-indigo-400" /> SASB</div>
                <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{frameworkProgress.sasb.percentage}%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 mb-2">
                <div className="bg-indigo-500 dark:bg-indigo-400 h-2.5 rounded-full" style={{ width: `${frameworkProgress.sasb.percentage}%` }}></div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{frameworkProgress.sasb.completed} / {frameworkProgress.sasb.total} Metrics</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 p-5">
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" /> Audit Trail
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 overflow-y-auto max-h-[300px] scrollbar-thin">
            <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-slate-100 dark:before:bg-slate-800">
              {recentActivity.length === 0 ? (
                 <p className="text-slate-400 dark:text-slate-500 text-sm pl-8">No recent activity found in your system.</p>
              ) : recentActivity.map((activity) => (
                <div key={activity.id} className="relative flex items-center group">
                  <div className={cn(
                    "flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 shrink-0 shadow-sm z-10 transition-colors",
                    activity.type === 'survey' 
                      ? "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" 
                      : "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                  )}>
                    <span className="text-xs font-bold">{activity.user.charAt(0)}</span>
                  </div>
                  <div className="ml-4 p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 shadow-sm flex-1 transition-colors">
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-snug">
                      <span className="font-bold text-slate-900 dark:text-slate-100">{activity.user}</span> {activity.action}
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mt-1 tracking-wider">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* TABLE */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden bg-white dark:bg-slate-900 transition-colors">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-row items-center justify-between transition-colors">
          <div>
            <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">Active Reports</CardTitle>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Track compliance and completion status.</p>
          </div>
          <Button variant="ghost" className="text-blue-600 dark:text-blue-400 font-bold hover:bg-blue-50 dark:hover:bg-slate-800" onClick={() => navigate('/app/reports')}>
            View All
          </Button>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50/80 dark:bg-slate-800/50">
              <TableRow className="border-slate-100 dark:border-slate-800">
                <TableHead className="font-bold text-slate-600 dark:text-slate-300 py-4 pl-6">Report Name</TableHead>
                <TableHead className="font-bold text-slate-600 dark:text-slate-300 py-4">Framework</TableHead>
                <TableHead className="font-bold text-slate-600 dark:text-slate-300 py-4">Completion</TableHead>
                <TableHead className="font-bold text-slate-600 dark:text-slate-300 py-4">Compliance Status</TableHead>
                <TableHead className="font-bold text-slate-600 dark:text-slate-300 py-4 pr-6 text-right">Stage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeReports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-slate-400 dark:text-slate-500 italic">No active reports found. Create one to get started!</TableCell>
                </TableRow>
              ) : activeReports.map((report) => (
                <TableRow key={report.id} className="border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer" onClick={() => navigate(`/app/report/${report.id}/design`)}>
                  <TableCell className="font-bold text-slate-800 dark:text-slate-200 py-4 pl-6 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">{report.name}</TableCell>
                  
                  <TableCell className="py-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider border",
                      report.framework === 'GRI' 
                        ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800" 
                        : "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800"
                    )}>
                      {report.framework}
                    </span>
                  </TableCell>

                  <TableCell className="py-4 w-48">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                        <div className={cn(
                          "h-2 rounded-full",
                          report.progress === 100 ? "bg-emerald-500" : "bg-blue-600 dark:bg-blue-500"
                        )} style={{ width: `${report.progress}%` }}></div>
                      </div>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300 w-8">{report.progress}%</span>
                    </div>
                  </TableCell>

                  <TableCell className="py-4">
                    <div className="flex items-center gap-1.5">
                      {report.compliance === 'in_accordance' || report.compliance === 'aligned' || report.compliance === 'In Accordance' || report.compliance === 'Aligned' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                      )}
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 capitalize">{String(report.compliance).replace('_', ' ')}</span>
                    </div>
                  </TableCell>

                  <TableCell className="py-4 pr-6 text-right">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-xs font-bold",
                      report.status === 'Completed' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : 
                      report.status === 'In Review' ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" : 
                      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    )}>
                      {report.status}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
};

export default DashboardPage;