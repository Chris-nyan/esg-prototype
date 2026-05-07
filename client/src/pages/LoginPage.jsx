/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

// Import the UI components from shadcn/ui
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Phone, ArrowRight } from 'lucide-react'; 

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/auth/login`, { email, password });
      
      // 1. Save the token and the role to local storage
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('userRole', response.data.role); // Save role so other parts of the app know who is logged in
      localStorage.setItem('userEmail', email);

      // 2. SMART ROUTING: Check the role and send them to the correct dashboard
      if (response.data.role === 'SUPER_ADMIN') {
        navigate('/admin/dashboard'); // RecyGlo Staff goes here
      } else {
        navigate('/app/dashboard');   // Regular Clients go here
      }

    } catch (err) {
      setError('Failed to log in. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-white font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* Left Side: Advanced Blue Branding Panel (Hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-500 via-blue-600 to-slate-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        
        {/* Decorative background glow */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute -top-[20%] -left-[10%] w-[500px] h-[500px] rounded-full bg-blue-400 mix-blend-screen filter blur-[100px] opacity-40"></div>
          <div className="absolute top-[60%] -right-[10%] w-[400px] h-[400px] rounded-full bg-blue-300 mix-blend-screen filter blur-[100px] opacity-20"></div>
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-16">
            {/* Added sizing classes to the desktop logo */}
            <img 
              src="https://www.recyglo.com/_next/image?url=%2Flogo%2Frecyglo.png&w=384&q=75" 
              alt="RecyGlo Logo" 
              className="h-10 w-auto" 
            />
          </div>
          
          <div className="max-w-md">
            <h2 className="text-4xl font-bold leading-tight mb-6 text-transparent bg-clip-text bg-gradient-to-r from-white to-blue-200">
              Future-proof your business model today.
            </h2>
            <p className="text-lg text-blue-100 mb-10 leading-relaxed font-light">
              Enabling modern companies to securely collect, evaluate, and share sustainability data through our industry-leading platform.
            </p>
          </div>
        </div>

        <div className="relative z-10">
          <img 
            src="https://accounts.esg.recyglo.com/assets/assets.DPN6YpUl.png" 
            alt="Sustainability Illustration"
            className="h-auto w-full max-w-md drop-shadow-2xl opacity-90 transition-transform duration-500 hover:scale-105"
          />
        </div>
      </div>

      {/* Right Side: Clean Login Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-8 sm:p-12 lg:p-24 bg-slate-50">
        
        {/* Mobile Header (Only shows on small screens) */}
        <div className="flex lg:hidden items-center gap-2 mb-12 w-full max-w-sm">
          {/* Added sizing classes to the mobile logo */}
          <img 
            src="https://www.recyglo.com/_next/image?url=%2Flogo%2Frecyglo.png&w=384&q=75" 
            alt="RecyGlo Logo" 
            className="h-10 w-auto" 
          />
        </div>

        <div className="w-full max-w-sm space-y-8">
          
          <div className="text-left space-y-2">
            <h1 className="text-3xl font-bold text-slate-900">Welcome back</h1>
            <p className="text-slate-500">
              Don't have an account yet?{" "}
              <Link to="#" className="text-blue-600 font-semibold hover:text-blue-700 transition-colors hover:underline">
                Sign up
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium text-slate-700">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@company.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`h-12 bg-white border-slate-200 focus-visible:ring-blue-600 focus-visible:border-blue-600 transition-all ${error ? "border-red-500 focus-visible:ring-red-500" : ""}`}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium text-slate-700">Password</Label>
                <Link to="#" className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors">
                  Forgot Password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 bg-white border-slate-200 focus-visible:ring-blue-600 focus-visible:border-blue-600 transition-all"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                <p className="text-red-600 text-sm font-medium text-center">{error}</p>
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full h-12 text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20 transition-all group"
              disabled={isLoading}
            >
              {isLoading ? 'Authenticating...' : 'Sign In'}
              {!isLoading && <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />}
            </Button>
          </form>

          {/* Footer Contact */}
          <div className="pt-8 mt-8 border-t border-slate-200 flex justify-center">
            <Button variant="ghost" className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors">
              <Phone className="mr-2 h-4 w-4" /> Need help logging in?
            </Button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LoginPage;