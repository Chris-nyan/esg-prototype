/* eslint-disable no-unused-vars */
import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Users, Building2, LogOut, Bell, ChevronsUpDown, Search, Settings, HelpCircle, LayoutDashboard, Sun, Moon, CreditCard
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from '@/lib/utils';
import { useLanguage } from "@/context/LanguageContext";
import { useTranslate } from "@/hooks/useTranslate";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTheme } from "@/context/ThemeContext"; 
import AIChatWidget from "@/components/ui/AIChatWidget"; 

// 🔥 FIX 1: Renamed from AppLayout to AdminLayout
const AdminLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, setLang } = useLanguage();
  const t = useTranslate();
  const { theme, setTheme } = useTheme();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole'); // Clear role on logout
    navigate('/login');
  };

  const adminNavLinks = [
    { title: "Admin Dashboard", href: '/admin/dashboard', icon: LayoutDashboard },
    { title: "Manage Companies", href: '/admin/companies', icon: Building2 },
    { title: "Manage Users", href: '/admin/users', icon: Users },
    { title: "Billing", href: '/admin/billing', icon: CreditCard },
    { title: "Platform Settings", href: '/admin/settings', icon: Settings },
  ];

  const user = {
    email: 'admin@recyglo.com', // Updated mockup for Admin
    initials: 'A',
    name: 'Super Admin'
  };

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
            RecyGlo Admin Portal
          </div>

          <nav className="space-y-1.5">
            {adminNavLinks.map((link) => {
              // 🔥 FIX 2: Check for '/admin/dashboard' instead of '/app/dashboard'
              const isActive = link.href === '/admin/dashboard' 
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
                <AvatarFallback className="bg-blue-600 text-white">{user.initials}</AvatarFallback>
              </Avatar>

              <div className="flex-1 text-left overflow-hidden">
                <p className="text-sm font-bold truncate text-slate-900 dark:text-slate-100">{user.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>

              <ChevronsUpDown className="h-4 w-4 text-slate-400" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56 dark:bg-slate-900 dark:border-slate-800">
              <DropdownMenuItem 
                onClick={() => navigate('/admin/settings')} // 🔥 Update this navigate path
                className="cursor-pointer dark:text-slate-200 dark:focus:bg-slate-800"
                >
                <Settings className="mr-2 h-4 w-4" />
                {t("layout.account_settings") || "Account Settings"}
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
              placeholder="Search companies, users, or settings..."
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

      <AIChatWidget />

    </div>
  );
};

// 🔥 FIX 3: Export the correct component name
export default AdminLayout;