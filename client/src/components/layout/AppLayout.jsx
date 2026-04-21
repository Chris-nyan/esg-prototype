import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { FileText, Users, Database, ClipboardList, LogOut, Bell, ChevronsUpDown, Search, Settings, HelpCircle, FolderOpen } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from '@/lib/utils';
import { useLanguage } from "@/context/LanguageContext";
import { useTranslate } from "@/hooks/useTranslate";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const AppLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, setLang } = useLanguage();
  const t = useTranslate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  // The titles will now re-render correctly when 'lang' changes
  const navLinks = [
    { title: t("layout.nav.materiality"), href: '/app/materiality-assessment', icon: FileText },
    { title: t("layout.nav.surveys"), href: '/app/surveys', icon: Users },
    { title: t("layout.nav.data_extraction"), href: '/app/data-extraction', icon: Database }, 
    { title: t("layout.nav.data_hub"), href: '/app/data-hub', icon: ClipboardList },
    { title: t("layout.nav.reports"), href: '/app/reports', icon: FolderOpen },
  ];

  const user = {
    email: 'chris@recyglo.com',
    initials: 'C',
    name: 'Christopher'
  };

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[280px_1fr] bg-[#F8FAFC]">

      {/* SIDEBAR */}
      <div className="hidden border-r bg-white md:flex flex-col h-screen sticky top-0">

        {/* LOGO */}
        <div className="flex items-center px-6 pt-8 pb-6">
          <img 
            src="https://www.recyglo.com/_next/image?url=%2Flogo%2Frecyglo.png&w=384&q=75" 
            alt="logo" 
            className="h-14"
          />
        </div>

        {/* MENU */}
        <div className="flex-1 px-4 overflow-y-auto">
          <div className="text-xs font-bold text-slate-400 uppercase mb-4 px-3 text-left">
            {t("layout.menu")}
          </div>

          <nav className="space-y-1.5">
            {navLinks.map((link) => {
              const isActive = location.pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  to={link.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-3 font-medium transition-colors",
                    isActive ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <link.icon className="h-5 w-5" />
                  {link.title}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* USER */}
        <div className="p-4 border-t">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-3 w-full p-2 hover:bg-slate-50 rounded-xl transition-colors outline-none">
              <Avatar className="h-9 w-9">
                <AvatarImage src="https://github.com/shadcn.png" />
                <AvatarFallback>{user.initials}</AvatarFallback>
              </Avatar>

              <div className="flex-1 text-left overflow-hidden">
                <p className="text-sm font-bold truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>

              <ChevronsUpDown className="h-4 w-4 text-slate-400" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem className="cursor-pointer">
                <Settings className="mr-2 h-4 w-4" />
                {t("layout.account_settings")}
              </DropdownMenuItem>

              <DropdownMenuItem className="cursor-pointer">
                <HelpCircle className="mr-2 h-4 w-4" />
                {t("layout.help")}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600 cursor-pointer">
                <LogOut className="mr-2 h-4 w-4" />
                {t("layout.logout")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* MAIN */}
      <div className="flex flex-col">

        {/* HEADER */}
        <header className="flex h-[72px] items-center justify-between px-8 bg-white border-b sticky top-0 z-30">

          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder={t("layout.search")}
              className="pl-9 bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-4">

            {/* LANGUAGE SELECTOR */}
            <Select value={lang} onValueChange={setLang}>
            <SelectTrigger className="w-[160px] bg-white border-slate-200 rounded-xl font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-xl shadow-xl">
              <SelectItem value="en">🇺🇸 English</SelectItem>
              <SelectItem value="th">🇹🇭 Thailand</SelectItem>
              <SelectItem value="vi">🇻🇳 Vietnam</SelectItem>
              <SelectItem value="ko">🇰🇷 Korean</SelectItem>
              <SelectItem value="my">🇲🇲 Myanmar</SelectItem>
              <SelectItem value="ms">🇲🇾 Malay</SelectItem>
            </SelectContent>
          </Select>

            {/* INVITE */}
            <Button variant="outline" className="rounded-xl border-slate-200 font-semibold hidden sm:flex">
              {t("layout.invite")}
            </Button>

            {/* NOTIFICATION */}
            <Button variant="ghost" size="icon" className="rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </Button>

          </div>
        </header>

        {/* CONTENT */}
        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>

      </div>
    </div>
  );
};

export default AppLayout;