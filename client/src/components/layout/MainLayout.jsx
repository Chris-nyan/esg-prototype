import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';

const MainLayout = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Clear the token from storage
    localStorage.removeItem('token');
    // Navigate back to the login page
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <nav className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800">ESG Portal</h1>
          <button 
            onClick={handleLogout}
            className="bg-red-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-600 transition-colors"
          >
            Logout
          </button>
        </nav>
      </header>
      <main>
        {/* The nested route component will be rendered here */}
        <Outlet /> 
      </main>
    </div>
  );
};

export default MainLayout;