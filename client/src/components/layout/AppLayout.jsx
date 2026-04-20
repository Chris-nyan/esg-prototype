import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { FileText, Users, Database, ClipboardList, LogOut, Bell, ChevronsUpDown, Search, Settings, HelpCircle, FolderOpen } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from '@/lib/utils';

const AppLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const navLinks = [
    { title: 'Materiality Topics', href: '/app/materiality-assessment', icon: FileText },
    { title: 'Surveys', href: '/app/surveys', icon: Users },
    { title: 'Data Extraction', href: '/app/data-extraction', icon: Database }, 
    { title: 'Data Hub', href: '/app/data-hub', icon: ClipboardList },
    { title: 'Reports', href: '/app/reports', icon: FolderOpen },
  ];

  const user = {
    email: 'chris@recyglo.com',
    initials: 'C',
    name: 'Christopher'
  };

  return (
    // Wider grid column (280px) to comfortably fit a larger logo
    <div className="grid min-h-screen w-full md:grid-cols-[280px_1fr] bg-[#F8FAFC] font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* --- SIDEBAR --- */}
      <div className="hidden border-r border-slate-200 bg-white md:flex flex-col h-screen sticky top-0 z-20">
        
        {/* BIG Logo Area */}
        <div className="flex items-center px-6 pt-8 pb-6">
          <img 
            src="https://www.recyglo.com/_next/image?url=%2Flogo%2Frecyglo.png&w=384&q=75" 
            alt="RecyGlo Logo" 
            className="h-14 w-auto drop-shadow-sm" // Much bigger logo (h-14 = 56px height)
          />
        </div>

        {/* Navigation Links */}
        <div className="flex-1 px-4 overflow-y-auto mt-2">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 px-3">
            Platform Menu
          </div>
          <nav className="space-y-1.5">
            {navLinks.map((link) => {
              const isActive = location.pathname.startsWith(link.href);
              return (
                <Link
                  key={link.title}
                  to={link.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-3 transition-all duration-200 font-medium group",
                    isActive 
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" 
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <link.icon className={cn(
                    "h-5 w-5 transition-colors", 
                    isActive ? "text-white" : "text-slate-400 group-hover:text-blue-600"
                  )} />
                  {link.title}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile Dropdown (Modern SaaS Style) */}
        <div className="p-4 border-t border-slate-100 mt-auto">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-3 w-full p-2 rounded-xl hover:bg-slate-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
              <Avatar className="h-10 w-10 border border-slate-200 shadow-sm">
                <AvatarImage src="https://github.com/shadcn.png" alt="@user" />
                <AvatarFallback className="bg-blue-100 text-blue-700 font-bold">{user.initials}</AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left truncate">
                <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 font-medium truncate">{user.email}</p>
              </div>
              <ChevronsUpDown className="h-4 w-4 text-slate-400" />
            </DropdownMenuTrigger>
            
            <DropdownMenuContent align="start" side="top" className="w-[248px] bg-white shadow-xl border border-slate-200 rounded-xl mb-2 p-1">
              <DropdownMenuItem className="cursor-pointer p-2.5 hover:bg-slate-50 rounded-lg font-medium text-slate-700">
                <Settings className="mr-2 h-4 w-4 text-slate-400" /> Account Settings
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer p-2.5 hover:bg-slate-50 rounded-lg font-medium text-slate-700">
                <HelpCircle className="mr-2 h-4 w-4 text-slate-400" /> Help & Support
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-slate-100 my-1" />
              <DropdownMenuItem 
                className="cursor-pointer p-2.5 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg font-semibold transition-colors" 
                onClick={handleLogout}
              >
                <LogOut className="mr-2 h-4 w-4" /> Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex flex-col max-h-screen overflow-hidden">
        
        {/* Minimal Top Header */}
        <header className="flex h-[72px] items-center justify-between gap-4 bg-white/80 backdrop-blur-md px-8 sticky top-0 z-10 border-b border-slate-200">
          
          {/* Global Search */}
          <div className="relative w-full max-w-md hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search surveys, topics, or data..." 
              className="pl-9 bg-slate-50 border-slate-200 hover:border-blue-300 focus-visible:ring-blue-600 transition-all rounded-full h-10" 
            />
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-4 ml-auto">
            <Button variant="outline" className="hidden lg:flex border-slate-200 text-slate-600 hover:text-blue-700 hover:bg-blue-50 hover:border-blue-200 rounded-full h-10 px-4 font-semibold transition-all">
              Invite Team
            </Button>
            
            <Button variant="ghost" size="icon" className="relative text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full h-10 w-10 transition-colors">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white"></span>
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-10">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>

      </div>
    </div>
  );
};

export default AppLayout;