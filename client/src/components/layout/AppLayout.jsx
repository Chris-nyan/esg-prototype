import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  LogOut, Bell, ChevronsUpDown, Search, Settings, Sun, Moon, Sparkles, AlertTriangle, Menu, X
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTranslate } from "@/hooks/useTranslate";
import { useTheme } from "@/context/ThemeContext"; 
import AIChatWidget from "@/components/ui/AIChatWidget"; 
import BrandLogo from "@/components/common/BrandLogo";
import LanguageSelect from "@/components/common/LanguageSelect";
import SidebarNav from "./SidebarNav";

const AppLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const t = useTranslate();
  const { theme, setTheme } = useTheme();

  const [, setAiQuota] = useState({ aiUsageCount: 0, aiUsageLimit: 20 }); // badge UI currently commented out below
  const [billing, setBilling] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false); // phone navigation drawer

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole'); // Also clear role if you set it
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    navigate('/login');
  };


  const savedEmail = localStorage.getItem('userEmail') || 'user@company.com';
  
  const user = {
    email: savedEmail,
    initials: savedEmail.charAt(0).toUpperCase(),
    name: savedEmail.split('@')[0] 
  };

  // White-label logo: the company's own logo (Company.logoUrl, from /api/billing/status), else RecyGlo's.
  const companyLogo = billing?.logoUrl;

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const fetchAiUsage = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/billing/status`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAiQuota({ aiUsageCount: res.data.aiUsageCount, aiUsageLimit: res.data.aiUsageLimit });
      setBilling(res.data);
    } catch (err) {
      console.error("Failed to fetch billing / AI usage:", err);
    }
  };

  useEffect(() => {
    fetchAiUsage();

    const handleUsageUpdate = (event) => {
      if (event.detail && typeof event.detail.newCount === 'number') {
         setAiQuota(prev => ({ ...prev, aiUsageCount: event.detail.newCount }));
      } else {
         fetchAiUsage();
      }
    };

    const handleSubscriptionRequired = () => {
      setBilling(prev => ({ ...(prev || {}), hasAccess: false, enforced: true }));
      window.alert(t("billing.read_only_alert"));
    };

    const handleCreditsInsufficient = () => {
      fetchAiUsage();
      if (window.confirm(t("credits.insufficient_alert"))) navigate('/app/billing');
    };
    window.addEventListener('credits-insufficient', handleCreditsInsufficient);
    window.addEventListener('ai-usage-updated', handleUsageUpdate);
    window.addEventListener('billing-updated', fetchAiUsage);
    window.addEventListener('subscription-required', handleSubscriptionRequired);
    return () => {
      window.removeEventListener('credits-insufficient', handleCreditsInsufficient);
      window.removeEventListener('ai-usage-updated', handleUsageUpdate);
      window.removeEventListener('billing-updated', fetchAiUsage);
      window.removeEventListener('subscription-required', handleSubscriptionRequired);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <div className="grid min-h-screen w-full grid-cols-[minmax(0,1fr)] md:grid-cols-[280px_minmax(0,1fr)] bg-[#F8FAFC] dark:bg-slate-950 transition-colors duration-300 relative">

      {/* PHONE NAV DRAWER */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label={t("layout.menu")}>
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(300px,85vw)] bg-white dark:bg-slate-900 shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-5 pt-5 pb-4">
              {companyLogo ? <img src={companyLogo} alt="Company logo" className="h-10 max-w-[180px] object-contain" /> : <BrandLogo variant="horizontal" className="h-9" />}
              <Button variant="ghost" size="icon" aria-label={t("layout.close_menu")} onClick={() => setMenuOpen(false)} className="rounded-xl"><X className="h-5 w-5" /></Button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4"><SidebarNav billing={billing} onNavigate={() => setMenuOpen(false)} /></div>
            <div className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-1">
              <button type="button" onClick={() => { setMenuOpen(false); navigate('/app/settings'); }} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">
                <Settings className="h-5 w-5" />{t("layout.account_settings")}
              </button>
              <button type="button" onClick={handleLogout} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
                <LogOut className="h-5 w-5" />{t("layout.logout")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <div className="hidden md:flex flex-col h-screen sticky top-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-colors duration-300 z-20">

        {/* 🔥 DYNAMIC SIDEBAR LOGO */}
        <div className="flex items-center px-6 pt-8 pb-6">
          {companyLogo ? (
            <img src={companyLogo} alt="Company logo" className="h-14 max-w-full object-contain" />
          ) : (
            <BrandLogo variant="horizontal" className="h-11 max-w-full" />
          )}
        </div>

        <div className="flex-1 px-4 pb-4 overflow-y-auto">
          <SidebarNav billing={billing} />
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-3 w-full p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors outline-none">
              <Avatar className="h-9 w-9">
                <AvatarImage src="https://github.com/shadcn.png" />
                <AvatarFallback>{user.initials}</AvatarFallback>
              </Avatar>

              <div className="flex-1 text-left overflow-hidden">
                <p className="text-sm font-bold truncate text-slate-900 dark:text-slate-100">{user.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>

              <ChevronsUpDown className="h-4 w-4 text-slate-400" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56 dark:bg-slate-900 dark:border-slate-800">
              <DropdownMenuItem 
                  onClick={() => navigate('/app/settings')} // 🔥 Change this line
                  className="cursor-pointer dark:text-slate-200 dark:focus:bg-slate-800"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  {t("layout.account_settings") || "Account Settings"}
                </DropdownMenuItem>

              {/* <DropdownMenuItem className="cursor-pointer dark:text-slate-200 dark:focus:bg-slate-800">
                <HelpCircle className="mr-2 h-4 w-4" />
                {t("layout.help") || "Help & Support"}
              </DropdownMenuItem> */}

              <DropdownMenuSeparator className="dark:bg-slate-800" />

              <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600 cursor-pointer dark:focus:bg-slate-800">
                <LogOut className="mr-2 h-4 w-4" />
                {t("layout.logout") || "Sign Out"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-col w-full min-w-0 overflow-hidden">

        {/* HEADER */}
        <header className="flex h-[72px] items-center justify-between gap-3 px-4 md:px-8 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10 transition-colors duration-300">

          {/* Phone: menu button + logo (the sidebar is hidden below md) */}
          <div className="flex items-center gap-2 md:hidden">
            <Button variant="ghost" size="icon" aria-label={t("layout.open_menu")} aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="rounded-xl text-slate-600 dark:text-slate-300">
              <Menu className="h-6 w-6" />
            </Button>
            {companyLogo ? <img src={companyLogo} alt="Company logo" className="h-8 max-w-[120px] object-contain" /> : <BrandLogo variant="horizontal" className="h-8" />}
          </div>

          <div className="relative w-full max-w-md hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder={t("layout.search") || "Search surveys, topics, or data..."}
              className="pl-9 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-200 focus-visible:ring-blue-600 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            
            {/* <div 
              className={cn(
                "hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border shadow-sm transition-colors",
                aiQuota.aiUsageCount >= aiQuota.aiUsageLimit 
                  ? "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/50" 
                  : "bg-indigo-50 border-indigo-200 dark:bg-indigo-900/30 dark:border-indigo-800/50"
              )}
              title="Monthly AI Tokens Used"
            >
              <Sparkles className={cn("h-4 w-4", aiQuota.aiUsageCount >= aiQuota.aiUsageLimit ? "text-red-500 dark:text-red-400" : "text-indigo-600 dark:text-indigo-400")} />
              <span className={cn("text-xs font-bold uppercase tracking-wider", aiQuota.aiUsageCount >= aiQuota.aiUsageLimit ? "text-red-600 dark:text-red-400" : "text-indigo-700 dark:text-indigo-300")}>
                AI: {aiQuota.aiUsageCount} / {aiQuota.aiUsageLimit}
              </span>
            </div> */}

            {/* CREDIT BALANCE */}
            {billing?.credits && (
              <button type="button" onClick={() => navigate('/app/billing')} title={billing.credits.planName}
                className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400 tabular-nums">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                {t("credits.badge").replace('{n}', Number(billing.credits.balance).toLocaleString('en-US'))}
              </button>
            )}

            {/* LANGUAGE SELECTOR */}
            <LanguageSelect className="w-[118px] sm:w-[160px]" />

            {/* THEME TOGGLE BUTTON */}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={toggleTheme}
              className="rounded-xl text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            {/* NOTIFICATION */}
            <Button variant="ghost" size="icon" className="hidden sm:inline-flex rounded-xl text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900"></span>
            </Button>

          </div>
        </header>

        {/* CONTENT */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          {billing && billing.onTrial && location.pathname !== '/app/billing' && (
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 dark:bg-emerald-900/20 dark:border-emerald-800/50 dark:text-emerald-200">
              <Sparkles className="h-5 w-5 shrink-0" />
              <p className="text-sm flex-1">
                {(billing.trialDaysLeft === 1 ? t("billing.trial_banner_one") : t("billing.trial_banner")).replace('{days}', billing.trialDaysLeft)}
              </p>
              <Button size="sm" className="rounded-lg bg-[#1F4335] hover:bg-[#1F4335]/90 text-white" onClick={() => navigate('/app/billing')}>
                {t("billing.choose_plan")}
              </Button>
            </div>
          )}
          {billing && billing.enforced && !billing.hasAccess && location.pathname !== '/app/billing' && (
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:border-amber-800/50 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <p className="text-sm flex-1">{billing.trialExpired ? t("billing.trial_ended_banner") : t("billing.banner")}</p>
              <Button size="sm" className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white" onClick={() => navigate('/app/billing')}>
                {t("billing.banner_cta")}
              </Button>
            </div>
          )}
          <Outlet />
        </main>

      </div>

      <AIChatWidget />

    </div>
  );
};

export default AppLayout;