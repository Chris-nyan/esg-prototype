import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, Building2, FileText, Activity, 
  ArrowUpRight, Loader2, MoreVertical, ShieldCheck, Wallet
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Link } from 'react-router-dom';
import StatusBadge from "@/components/common/StatusBadge";
import { formatMoney } from "@/lib/billing";

// --- Custom Tooltip for the Chart ---
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-sm border border-slate-800 text-white p-3 rounded-xl shadow-xl z-50">
        <p className="font-bold text-sm mb-1">{label}</p>
        <div className="flex items-center gap-2 text-sm text-blue-200">
          <div className="h-2 w-2 rounded-full bg-blue-500"></div>
          <span>Active Companies: <strong className="text-white ml-1">{payload[0].value}</strong></span>
        </div>
      </div>
    );
  }
  return null;
};

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [billing, setBilling] = useState(null);

  // 🔥 Placeholder data for the chart until your backend sends historical time-series data!
  const mockChartData = [
    { name: 'Jan', companies: 4 },
    { name: 'Feb', companies: 7 },
    { name: 'Mar', companies: 12 },
    { name: 'Apr', companies: 18 },
    { name: 'May', companies: 25 },
    { name: 'Jun', companies: 38 },
    { name: 'Jul', companies: 54 },
  ];

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/dashboard`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);
        // Billing summary is optional: the dashboard still renders if Stripe/billing is unavailable.
        axios.get(`${import.meta.env.VITE_API_URL}/api/admin/billing/overview`)
          .then(r => setBilling(r.data))
          .catch(e => console.error("Failed to fetch billing overview", e));
      } catch (err) {
        console.error("Failed to fetch admin stats", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <div className="flex h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;

  const stats = [
    { title: "Total Workspaces", value: data?.stats.companies || 0, change: "Client companies on the platform", icon: Building2, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/20" },
    { title: "Registered Users", value: data?.stats.users || 0, change: "Across all companies", icon: Users, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
    { title: "Reports Generated", value: data?.stats.reports || 0, change: "GRI and SASB reports", icon: FileText, color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-900/20" },
    { title: "Monthly Recurring Revenue", value: billing?.totals?.mrr != null ? formatMoney(billing.totals.mrr, billing.totals.currency, { compact: true }) : "—", change: billing ? `${billing.totals.active} active subscription${billing.totals.active === 1 ? '' : 's'}${billing.testMode ? ' · Stripe test mode' : ''}` : "Billing data unavailable", icon: Wallet, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/20" },
  ];

  return (
    <div className="space-y-8 fade-in animate-in duration-500 text-left pb-12">
      
      {/* --- HEADER --- */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-3">
            Super Admin Portal
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Platform overview and real-time database metrics.</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-11 px-6 rounded-xl shadow-md">
          Download System Report
        </Button>
      </div>

      {/* --- KPI STATS GRID --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <Card key={i} className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120] hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className={cn("p-3 rounded-xl", stat.bg)}>
                  <stat.icon className={cn("h-6 w-6", stat.color)} />
                </div>

              </div>
              <div>
                <h3 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mb-1">{stat.value}</h3>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{stat.title}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-3">{stat.change}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* --- BILLING: NEEDS ATTENTION --- */}
      {billing?.attention?.length > 0 && (
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg dark:text-slate-100">Billing needs attention</CardTitle>
              <CardDescription>{billing.attention.length} compan{billing.attention.length === 1 ? 'y' : 'ies'} awaiting payment, past due or unpaid.</CardDescription>
            </div>
            <Link to="/admin/billing" className="text-sm font-semibold text-blue-600 hover:underline">View billing</Link>
          </CardHeader>
          <CardContent className="pt-0 divide-y divide-slate-100 dark:divide-slate-800">
            {billing.attention.slice(0, 5).map(r => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <StatusBadge status={r.status} />
                <Link to={`/admin/companies/${r.id}`} className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600">{r.name}</Link>
                {r.amount != null && <span className="text-sm text-slate-500 dark:text-slate-400">{formatMoney(r.amount, r.currency)}/{r.interval === 'year' ? 'yr' : 'mo'}</span>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* --- CHART & OVERVIEW SECTION --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Growth Chart */}
        <Card className="lg:col-span-2 border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <CardTitle className="text-lg dark:text-slate-100">Platform Growth</CardTitle>
            <CardDescription>New company workspaces onboarded over the last 7 months.</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="w-full h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCompanies" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#475569" opacity={0.2} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 12}} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="companies" stroke="#3B82F6" strokeWidth={3} fillOpacity={1} fill="url(#colorCompanies)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions / System Health */}
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <CardTitle className="text-lg dark:text-slate-100">System Health</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 font-medium">Database Storage</span>
                <span className="text-slate-700 dark:text-slate-300 font-bold">24%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 w-[24%] rounded-full"></div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 font-medium">Server Load</span>
                <span className="text-slate-700 dark:text-slate-300 font-bold">18%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 w-[18%] rounded-full"></div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 font-medium">AI Token Quota</span>
                <span className="text-slate-700 dark:text-slate-300 font-bold">62%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 w-[62%] rounded-full"></div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button variant="outline" className="w-full border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold">
                View Server Logs
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* --- RECENT ACTIVITY TABLE --- */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-[#0B1120]">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
          <CardTitle className="text-lg dark:text-slate-100">Audit Log</CardTitle>
          <CardDescription>Latest actions performed across all workspaces.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-[#111827] text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-4 pl-6">Event Description</th>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4 text-right pr-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {data?.recentActivity?.length > 0 ? data.recentActivity.map((activity, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="p-4 pl-6">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                        <span className="font-medium text-slate-700 dark:text-slate-300">{activity.msg}</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-500 dark:text-slate-400 font-medium">
                      {activity.time}
                    </td>
                    <td className="p-4 text-right pr-4">
                      <Button variant="ghost" size="icon" className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="3" className="p-8 text-center text-slate-500">No recent activity found in the logs.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      
    </div>
  );
};

export default AdminDashboardPage;