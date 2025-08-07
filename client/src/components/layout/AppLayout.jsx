import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Clock, FileText, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const AppLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const navLinks = [
    { title: 'Topics', href: '/app/materiality-assessment', icon: FileText },
    { title: 'Surveys', href: '/app/surveys', icon: Users },
  ];

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[240px_1fr]">
      {/* --- Sidebar --- */}
      <div className="hidden border-r bg-white md:block">
        <div className="flex h-full max-h-screen flex-col">
          <div className="flex h-20 items-center justify-center border-b px-6">
            {/* Replace with your actual logo component or img tag */}
            <div className="w-40 h-20 rounded-md flex items-center justify-center text-sm text-gray-500">
              <img src="https://www.recyglo.com/_next/image?url=%2Flogo%2Frecyglo.png&w=384&q=75" alt="" />
            </div>
          </div>
          <div className="flex-1 py-4">
            <nav className="grid items-start px-4 text-sm font-medium">
              <div className="p-4 rounded-lg bg-green-50">
                <div className="flex items-center gap-3 mb-4">
                  <Clock className="h-5 w-5 text-green-700" />
                  <span className="font-semibold text-green-800">Materiality dashboard</span>
                </div>
                <div className="space-y-1 pl-2">
                  {navLinks.map((link) => (
                    <Link
                      key={link.title}
                      to={link.href}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-gray-600 transition-all hover:bg-green-100/50 hover:text-green-800 relative",
                        location.pathname.startsWith(link.href) && "bg-white text-green-800 shadow-sm border"
                      )}
                    >
                      {location.pathname.startsWith(link.href) && (
                        <div className="absolute left-0 top-0 h-full w-1 bg-gray-800 rounded-r-full"></div>
                      )}
                      <link.icon className="h-4 w-4" />
                      {link.title}
                    </Link>
                  ))}
                </div>
              </div>
            </nav>
          </div>
          <div className="mt-auto p-4">
            <Button variant="outline" className="w-full bg-green-50 text-green-800 hover:bg-green-100" onClick={handleLogout}>
              Exit
            </Button>
          </div>
        </div>
      </div>
      
      {/* --- Main Content Area --- */}
      <div className="flex flex-col bg-gray-50/50 max-h-screen">
        <header className="flex h-14 items-center gap-4 border-b bg-white px-6 lg:h-[60px]">
           <div className="w-full flex-1">
             {/* Header content can be dynamic based on the page */}
           </div>
           {/* You can add user profile/settings button here */}
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
