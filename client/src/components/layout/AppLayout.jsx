import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
// Added Sun and Moon icons for the toggle
import { FileText, Users, Database, ClipboardList, LogOut, Bell, ChevronsUpDown, Search, Settings, HelpCircle, FolderOpen, LayoutDashboard, Sun, Moon } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from '@/lib/utils';
import { useLanguage } from "@/context/LanguageContext";
import { useTranslate } from "@/hooks/useTranslate";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// Import the new theme hook
import { useTheme } from "@/context/ThemeContext"; 

// 🔥 IMPORT YOUR NEW CHAT WIDGET HERE (Adjust path if you saved it elsewhere)
import AIChatWidget from "@/components/ui/AIChatWidget"; 

const AppLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, setLang } = useLanguage();
  const t = useTranslate();
  // Pull the theme state
  const { theme, setTheme } = useTheme();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const navLinks = [
    { title: t("layout.nav.dashboard") || "Dashboard", href: '/app/dashboard', icon: LayoutDashboard },
    { title: t("layout.nav.materiality") || "Materiality Topics", href: '/app/materiality-assessment', icon: FileText },
    { title: t("layout.nav.surveys") || "Surveys", href: '/app/surveys', icon: Users },
    { title: t("layout.nav.data_extraction") || "Data Extraction", href: '/app/data-extraction', icon: Database }, 
    { title: t("layout.nav.data_hub") || "Data Hub", href: '/app/data-hub', icon: ClipboardList },
    { title: t("layout.nav.reports") || "Reports", href: '/app/reports', icon: FolderOpen },
  ];

  // const user = {
  //   email: 'chris@recyglo.com',
  //   initials: 'C',
  //   name: 'Christopher'
  // };

  // 🔥 Delete the hardcoded 'chris@recyglo.com' block and paste this:
  const savedEmail = localStorage.getItem('userEmail') || 'user@company.com';
  
  const user = {
    email: savedEmail,
    initials: savedEmail.charAt(0).toUpperCase(),
    // Grabs the part before the '@' symbol to use as a display name
    name: savedEmail.split('@')[0] 
  };

  // Toggle function
  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[280px_1fr] bg-[#F8FAFC] dark:bg-slate-950 transition-colors duration-300 relative">

      {/* SIDEBAR */}
      <div className="hidden md:flex flex-col h-screen sticky top-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-colors duration-300 z-20">

        <div className="flex items-center px-6 pt-8 pb-6">
          <img 
            src="https://www.recyglo.com/_next/image?url=%2Flogo%2Frecyglo.png&w=384&q=75" 
            alt="logo" 
            className="h-14"
          />
        </div>

        <div className="flex-1 px-4 overflow-y-auto">
          <div className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-4 px-3 text-left">
            {t("layout.menu") || "Platform Menu"}
          </div>

          <nav className="space-y-1.5">
            {navLinks.map((link) => {
              const isActive = link.href === '/app/dashboard' 
                ? location.pathname === link.href 
                : location.pathname.startsWith(link.href);
                
              return (
                <Link
                  key={link.href}
                  to={link.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-3 font-medium transition-colors",
                    isActive 
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" 
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  )}
                >
                  <link.icon className="h-5 w-5" />
                  {link.title}
                </Link>
              );
            })}
          </nav>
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
              <DropdownMenuItem className="cursor-pointer dark:text-slate-200 dark:focus:bg-slate-800">
                <Settings className="mr-2 h-4 w-4" />
                {t("layout.account_settings") || "Account Settings"}
              </DropdownMenuItem>

              <DropdownMenuItem className="cursor-pointer dark:text-slate-200 dark:focus:bg-slate-800">
                <HelpCircle className="mr-2 h-4 w-4" />
                {t("layout.help") || "Help & Support"}
              </DropdownMenuItem>

              <DropdownMenuSeparator className="dark:bg-slate-800" />

              <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600 cursor-pointer dark:focus:bg-slate-800">
                <LogOut className="mr-2 h-4 w-4" />
                {t("layout.logout") || "Sign Out"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-col w-full overflow-hidden">

        {/* HEADER */}
        <header className="flex h-[72px] items-center justify-between px-8 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10 transition-colors duration-300">

          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder={t("layout.search") || "Search surveys, topics, or data..."}
              className="pl-9 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-200 focus-visible:ring-blue-600 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-4">

            {/* LANGUAGE SELECTOR */}
            <Select value={lang} onValueChange={setLang}>
            <SelectTrigger className="w-[160px] bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 dark:text-slate-200 rounded-xl font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-xl shadow-xl dark:bg-slate-900 dark:border-slate-800">
              <SelectItem value="en" className="dark:text-slate-200 dark:focus:bg-slate-800">🇺🇸 English</SelectItem>
              <SelectItem value="th" className="dark:text-slate-200 dark:focus:bg-slate-800">🇹🇭 Thailand</SelectItem>
              <SelectItem value="vi" className="dark:text-slate-200 dark:focus:bg-slate-800">🇻🇳 Vietnam</SelectItem>
              <SelectItem value="ko" className="dark:text-slate-200 dark:focus:bg-slate-800">🇰🇷 Korean</SelectItem>
              <SelectItem value="my" className="dark:text-slate-200 dark:focus:bg-slate-800">🇲🇲 Myanmar</SelectItem>
              <SelectItem value="ms" className="dark:text-slate-200 dark:focus:bg-slate-800">🇲🇾 Malay</SelectItem>
            </SelectContent>
          </Select>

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
            <Button variant="ghost" size="icon" className="rounded-xl text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900"></span>
            </Button>

          </div>
        </header>

        {/* CONTENT */}
        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>

      </div>

      {/* THE CHAT WIDGET LIVES HERE, OUTSIDE THE MAIN SCROLLABLE AREA */}
      <AIChatWidget />

    </div>
  );
};

export default AppLayout;