import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Frame } from 'lucide-react';

const navItems = [
  {
    title: "Materiality",
    url: "/app/materiality-assessment",
    icon: LayoutDashboard,
  },
  // You can add more navigation links here in the future
];

const AppLayout = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const user = {
    email: 'chris@recyglo.com',
    role: 'Recyglo'
  };

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      {/* --- Sidebar --- */}
      <div className="hidden border-r bg-gray-100/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link to="/app" className="flex items-center gap-2 font-semibold">
              <Frame className="h-6 w-6" />
              <span>ESG Portal</span>
            </Link>
          </div>
          <div className="flex-1">
            <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
              {navItems.map((item) => (
                <Link
                  key={item.title}
                  to={item.url}
                  className="flex items-center gap-3 rounded-lg bg-gray-100 px-3 py-2 text-gray-900 transition-all hover:text-gray-900"
                >
                  <item.icon className="h-4 w-4" />
                  {item.title}
                </Link>
              ))}
            </nav>
          </div>
          <div className="mt-auto p-4 border-t">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-semibold text-sm">{user.email}</p>
                <p className="text-xs text-gray-500">{user.role}</p>
              </div>
              <button onClick={handleLogout} className="p-2 rounded-lg hover:bg-gray-200">
                <LogOut className="h-5 w-5 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* --- Main Content Area --- */}
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-gray-100/40 px-6 lg:h-[60px]">
           <div className="w-full flex-1">
             <h1 className="text-lg font-semibold">Dashboard</h1>
           </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;