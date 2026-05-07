/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslate } from "@/hooks/useTranslate";
import { 
  FileText, Users, Database, AlertCircle, 
  CheckCircle2, Clock, ArrowRight, 
  UploadCloud, Globe2, TrendingUp, ShieldCheck,
  Activity, Loader2, MoreHorizontal, Target
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, 
  CartesianGrid, XAxis, YAxis, AreaChart, Area 
} from 'recharts';
import { cn } from "@/lib/utils";

const DashboardPage = () => {
  const t = useTranslate();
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
        
        // 🔥 GRAB THE VIP BADGE (TOKEN)
        const token = localStorage.getItem('token');
        
        // 🔥 SHOW THE BADGE TO THE BACKEND IN THE HEADERS
        const res = await axios.get(`${baseUrl}/api/reports/dashboard/summary`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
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
      <div className="h-[80vh] flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 transition-colors">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600 dark:text-blue-400 mb-4" />
        <p className="text-slate-500 dark:text-slate-400 font-medium">{t('main-dashboard.loading') || "Loading ESG Command Center..."}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-center px-4 bg-slate-50 dark:bg-slate-950 transition-colors">
        <AlertCircle className="h-12 w-12 text-red-500 dark:text-red-400 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">{t('main-dashboard.error.title') || "Connection Error"}</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-md">{t('main-dashboard.error.message') || "We couldn't connect to the dashboard API. Please ensure your backend server is running."}</p>
        <Button onClick={() => window.location.reload()} className="bg-slate-900 dark:bg-blue-600 text-white">{t('main-dashboard.error.try_again') || "Try Again"}</Button>
      </div>
    );
  }

  const { stats, stakeholderData, activeReports, recentActivity, frameworkProgress, trendData } = data;
  const totalStakeholders = stakeholderData.reduce((acc, curr) => acc + curr.value, 0);
  const responseRate = totalStakeholders === 0 ? 0 : Math.round((stakeholderData[0].value / totalStakeholders) * 100);
  const numericCompliance = parseInt(stats.complianceScore) || 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-8 font-sans text-left transition-colors duration-300">
      
      <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
        
        {/* TOP KPI CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 flex justify-between items-center shadow-sm border border-slate-200 dark:border-slate-800 transition-colors">
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">{t('main-dashboard.kpi.active_reports') || "Active Reports"}</p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.activeReports} <span className="text-emerald-500 text-sm font-semibold ml-1">+12%</span></h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm transition-colors">
              <FileText className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 flex justify-between items-center shadow-sm border border-slate-200 dark:border-slate-800 transition-colors">
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">{t('main-dashboard.kpi.pending_surveys') || "Pending Surveys"}</p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.pendingSurveys} <span className="text-emerald-500 text-sm font-semibold ml-1">+5%</span></h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-sm transition-colors">
              <Users className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 flex justify-between items-center shadow-sm border border-slate-200 dark:border-slate-800 transition-colors">
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">{t('main-dashboard.kpi.data_extracted') || "Data Extracted"}</p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{stats.dataPoints} <span className="text-red-500 text-sm font-semibold ml-1">-2%</span></h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-purple-600 dark:text-purple-400 shadow-sm transition-colors">
              <Database className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 flex justify-between items-center shadow-sm border border-slate-200 dark:border-slate-800 transition-colors">
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">{t('main-dashboard.buttons.upload_data') || "Upload Data"}</p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t('main-dashboard.kpi.action') || "Action"}</h3>
            </div>
            <button onClick={() => navigate('/app/data-extraction')} className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center text-slate-600 dark:text-slate-300 shadow-sm cursor-pointer">
              <UploadCloud className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* MIDDLE SECTION: PROMO & GAUGES */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-auto lg:h-[280px]">
          
          {/* Welcome Promo Card */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-800 dark:from-blue-600 dark:to-indigo-900 rounded-2xl p-7 flex flex-col justify-between text-white relative overflow-hidden shadow-sm h-[280px] transition-colors">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full blur-3xl -translate-y-10 translate-x-10 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-40 h-40 bg-blue-400 opacity-20 rounded-full blur-2xl translate-y-10 -translate-x-10 pointer-events-none"></div>
            
            <div className="z-10 relative">
              <p className="text-sm font-medium text-blue-100 mb-1">{t('main-dashboard.promo.welcome') || "Welcome back,"}</p>
              <h2 className="text-3xl font-bold mb-3 tracking-tight">{t('main-dashboard.promo.name') || "ESG Commander"}</h2>
              <p className="text-sm text-blue-100/80 max-w-[220px] leading-relaxed">
                {t('main-dashboard.promo.description') || "Glad to see you again! Track your sustainability metrics and compliance gaps."}
              </p>
            </div>
            <div className="z-10 mt-auto pt-4 flex items-center text-sm font-bold cursor-pointer hover:underline">
              {t('main-dashboard.promo.tap_record') || "Tap to record"} <ArrowRight className="ml-2 w-4 h-4" />
            </div>
          </div>

          {/* Compliance Circular Gauge */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col items-center relative h-[280px] transition-colors">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 self-start w-full transition-colors">{t('main-dashboard.compliance_gauge.title') || "Compliance Rate"}</h3>
            <p className="text-slate-400 dark:text-slate-500 text-sm self-start w-full mb-2 transition-colors">{t('main-dashboard.compliance_gauge.subtitle') || "From all active reports"}</p>
            
            <div className="w-full flex-1 relative flex items-center justify-center mt-4">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={[{ value: numericCompliance }, { value: 100 - numericCompliance }]}
                    cx="50%"
                    cy="80%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={80}
                    outerRadius={95}
                    paddingAngle={0}
                    dataKey="value"
                    stroke="none"
                    cornerRadius={10}
                  >
                    <Cell fill="#3B82F6" className="dark:fill-blue-500" />
                    <Cell fill="#E2E8F0" className="dark:fill-slate-800" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-end pb-4 pointer-events-none">
                <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-full text-blue-600 dark:text-blue-400 mb-2 transition-colors">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-3xl font-bold text-slate-800 dark:text-slate-100 leading-none transition-colors">{numericCompliance}%</span>
                <span className="text-xs text-slate-400 dark:text-slate-500 mt-1 transition-colors">{t('main-dashboard.compliance_gauge.footer') || "Based on Frameworks"}</span>
              </div>
            </div>
          </div>

          {/* Stakeholder Tracking */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col h-[280px] transition-colors">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 transition-colors">{t('main-dashboard.survey_tracking.title') || "Survey Tracking"}</h3>
                <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5 transition-colors">{t('main-dashboard.survey_tracking.subtitle') || "Stakeholder Engagement"}</p>
              </div>
              <Button variant="ghost" size="icon" className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"><MoreHorizontal className="w-5 h-5" /></Button>
            </div>
            
            <div className="flex-1 flex flex-col justify-center gap-6">
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 flex justify-between items-center transition-colors">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1 transition-colors">{t('main-dashboard.survey_tracking.responded') || "Responded"}</p>
                  <h4 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">{stakeholderData[0]?.value || 0} {t('main-dashboard.survey_tracking.users') || "users"}</h4>
                </div>
                <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-colors">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 flex justify-between items-center transition-colors">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1 transition-colors">{t('main-dashboard.survey_tracking.pending') || "Pending"}</p>
                  <h4 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors">{stakeholderData[1]?.value || 0} {t('main-dashboard.survey_tracking.users') || "users"}</h4>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center transition-colors">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* CHARTS ROW */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Area Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 min-h-[350px] flex flex-col transition-colors">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 transition-colors">{t('main-dashboard.metrics_overview.title') || "Metrics Overview"}</h3>
                <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5 transition-colors"><span className="text-emerald-500 dark:text-emerald-400 font-bold">(+5) {t('main-dashboard.metrics_overview.more') || "more"}</span> {t('main-dashboard.metrics_overview.in_year') || "in 2024"}</p>
              </div>
            </div>
            
            <div className="flex-1 w-full relative">
              {trendData && trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorGri" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorSasb" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-slate-200 dark:stroke-slate-700" opacity={0.5} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748B', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748B', fontSize: 12}} />
                    <Tooltip 
                      contentStyle={{borderRadius: '12px', border: 'none', backgroundColor: '#1E293B', color: '#F8FAFC', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)'}} 
                      itemStyle={{ color: '#F8FAFC' }}
                    />
                    <Area type="monotone" dataKey="gri" name="GRI" stroke="#3B82F6" strokeWidth={3} fillOpacity={1} fill="url(#colorGri)" />
                    <Area type="monotone" dataKey="sasb" name="SASB" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorSasb)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400 dark:text-slate-500 italic text-sm transition-colors">{t('main-dashboard.metrics_overview.empty') || "No trend data available yet."}</div>
              )}
            </div>
          </div>

          {/* Framework Progress Bars */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col transition-colors">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1 transition-colors">{t('main-dashboard.frameworks.title') || "Frameworks"}</h3>
            <p className="text-slate-400 dark:text-slate-500 text-sm mb-8 transition-colors"><span className="text-emerald-500 dark:text-emerald-400 font-bold">(+23%)</span> {t('main-dashboard.frameworks.completion') || "completion this week"}</p>
            
            <div className="flex-1 flex flex-col justify-center space-y-8">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3 font-bold text-slate-800 dark:text-slate-100 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 transition-colors"><Globe2 className="w-4 h-4" /></div>
                    {t('main-dashboard.frameworks.gri') || "GRI Standards"}
                  </div>
                  <span className="text-lg font-bold text-slate-800 dark:text-slate-100 transition-colors">{frameworkProgress.gri.percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 transition-colors">
                  <div className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full relative transition-colors" style={{ width: `${frameworkProgress.gri.percentage}%` }}>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white dark:bg-slate-900 rounded-full border-2 border-blue-600 dark:border-blue-500 transition-colors"></div>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 text-right transition-colors">{frameworkProgress.gri.completed} / {frameworkProgress.gri.total} {t('main-dashboard.frameworks.disclosures') || "Disclosures"}</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3 font-bold text-slate-800 dark:text-slate-100 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 transition-colors"><TrendingUp className="w-4 h-4" /></div>
                    {t('main-dashboard.frameworks.sasb') || "SASB Standards"}
                  </div>
                  <span className="text-lg font-bold text-slate-800 dark:text-slate-100 transition-colors">{frameworkProgress.sasb.percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 transition-colors">
                  <div className="bg-emerald-500 dark:bg-emerald-500 h-2 rounded-full relative transition-colors" style={{ width: `${frameworkProgress.sasb.percentage}%` }}>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white dark:bg-slate-900 rounded-full border-2 border-emerald-500 dark:border-emerald-500 transition-colors"></div>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 text-right transition-colors">{frameworkProgress.sasb.completed} / {frameworkProgress.sasb.total} {t('main-dashboard.frameworks.metrics') || "Metrics"}</p>
              </div>
            </div>
          </div>

        </div>

        {/* BOTTOM ROW: TABLE & AUDIT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col transition-colors">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 transition-colors">{t('main-dashboard.active_reports.title') || "Active Reports"}</h3>
                <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5 transition-colors">{t('main-dashboard.active_reports.subtitle') || "Track compliance and completion status"}</p>
              </div>
              <Button variant="ghost" onClick={() => navigate('/app/reports')} className="text-blue-600 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:underline transition-colors">{t('main-dashboard.buttons.view_all') || "View All"}</Button>
            </div>
            
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-100 dark:border-slate-800 hover:bg-transparent transition-colors">
                    <TableHead className="font-bold text-slate-400 dark:text-slate-500 uppercase text-[10px] tracking-wider py-4 pl-0 transition-colors">{t('main-dashboard.active_reports.columns.companies') || "COMPANIES"}</TableHead>
                    <TableHead className="font-bold text-slate-400 dark:text-slate-500 uppercase text-[10px] tracking-wider py-4 transition-colors">{t('main-dashboard.active_reports.columns.framework') || "FRAMEWORK"}</TableHead>
                    <TableHead className="font-bold text-slate-400 dark:text-slate-500 uppercase text-[10px] tracking-wider py-4 transition-colors">{t('main-dashboard.active_reports.columns.compliance') || "COMPLIANCE"}</TableHead>
                    <TableHead className="font-bold text-slate-400 dark:text-slate-500 uppercase text-[10px] tracking-wider py-4 text-center transition-colors">{t('main-dashboard.active_reports.columns.completion') || "COMPLETION"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeReports.length === 0 ? (
                    <TableRow className="border-none hover:bg-transparent">
                      <TableCell colSpan={4} className="text-center py-8 text-slate-400 dark:text-slate-500 italic transition-colors">{t('main-dashboard.active_reports.empty') || "No active reports found."}</TableCell>
                    </TableRow>
                  ) : activeReports.map((report) => (
                    <TableRow key={report.id} className="border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer" onClick={() => navigate(`/app/report/${report.id}/design`)}>
                      <TableCell className="font-bold text-slate-800 dark:text-slate-200 py-4 pl-0 transition-colors">
                        <div className="flex items-center gap-3">
                           <div className="w-8 h-8 rounded bg-blue-50 dark:bg-slate-800 flex items-center justify-center text-blue-600 dark:text-blue-400 transition-colors">
                             <Target className="w-4 h-4" />
                           </div>
                           <span className="truncate max-w-[150px] block">{report.name}</span>
                        </div>
                      </TableCell>
                      
                      <TableCell className="py-4">
                        <span className="text-sm font-bold text-slate-500 dark:text-slate-400 transition-colors">{report.framework}</span>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="flex items-center gap-1.5 transition-colors">
                          {report.compliance === 'in_accordance' || report.compliance === 'aligned' || report.compliance === 'In Accordance' || report.compliance === 'Aligned' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 dark:text-emerald-400 transition-colors" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-amber-500 dark:text-amber-400 transition-colors" />
                          )}
                          <span className="text-sm font-bold text-slate-800 dark:text-slate-200 capitalize truncate max-w-[120px] transition-colors">{String(report.compliance).replace('_', ' ')}</span>
                        </div>
                      </TableCell>

                      <TableCell className="py-4">
                        <div className="flex flex-col items-center justify-center gap-1 w-full transition-colors">
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 transition-colors">{report.progress}%</span>
                          <div className="w-24 bg-slate-100 dark:bg-slate-700 rounded-full h-1.5 transition-colors">
                            <div className="bg-blue-600 dark:bg-blue-500 h-1.5 rounded-full transition-colors" style={{ width: `${report.progress}%` }}></div>
                          </div>
                        </div>
                      </TableCell>

                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col transition-colors">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 transition-colors">{t('main-dashboard.audit_trail.title') || "Audit Trail"}</h3>
            <p className="text-slate-400 dark:text-slate-500 text-sm mt-0.5 mb-6 transition-colors"><span className="text-emerald-500 dark:text-emerald-400 font-bold">+10%</span> {t('main-dashboard.audit_trail.this_month') || "this month"}</p>
            
            <div className="flex-1 overflow-y-auto max-h-[300px] scrollbar-hide pr-2">
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-2.5 before:-translate-x-px before:h-full before:w-[2px] before:bg-slate-100 dark:before:bg-slate-800 transition-colors">
                {recentActivity.length === 0 ? (
                   <p className="text-slate-400 dark:text-slate-500 text-sm pl-8 transition-colors">{t('main-dashboard.audit_trail.empty') || "No recent activity found."}</p>
                ) : recentActivity.map((activity) => (
                  <div key={activity.id} className="relative flex items-start group">
                    <div className="w-5 h-5 rounded-full border-4 border-white dark:border-slate-900 bg-blue-600 dark:bg-blue-500 shrink-0 z-10 mt-1 transition-colors"></div>
                    <div className="ml-4 flex-1">
                      <p className="text-sm text-slate-800 dark:text-slate-200 font-bold leading-snug transition-colors">
                        {activity.user}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 transition-colors">{activity.action}</p>
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mt-1 tracking-wider transition-colors">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default DashboardPage;