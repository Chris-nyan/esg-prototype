/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

// Import the UI components from shadcn/ui
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Phone, ArrowRight, ShieldCheck, Mail, Lock, Loader2, Database } from 'lucide-react'; 
import { cn } from "@/lib/utils";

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
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('userRole', response.data.role); 
      localStorage.setItem('userEmail', email);

      if (response.data.role === 'SUPER_ADMIN') {
        navigate('/admin/dashboard'); 
      } else {
        navigate('/app/dashboard');   
      }

    } catch (err) {
      setError('Invalid credentials. Please verify your email and password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#020617] relative overflow-hidden font-sans selection:bg-blue-500/30">
      
      {/* --- ADVANCED BACKGROUND DECORATION --- */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-5%] left-[-5%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-[-5%] right-[-5%] w-[50%] h-[50%] rounded-full bg-indigo-900/20 blur-[120px]" />
        {/* Subtle Grid Pattern */}
        <div className="absolute inset-0 opacity-[0.05] pointer-events-none" 
             style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h40v40H0V0zm1 1v38h38V1H1z' fill='%23ffffff' fill-opacity='1' fill-rule='evenodd'/%3E%3C/svg%3E")` }} 
        />
      </div>

      <div className="relative z-10 w-full max-w-6xl px-6 grid lg:grid-cols-2 gap-16 items-center">
        
        {/* --- LEFT SIDE: THE MISSION --- */}
        <div className="hidden lg:block text-left space-y-10 animate-in fade-in slide-in-from-left-10 duration-1000">
          <div className="space-y-6">
            <div className="h-12 w-12 bg-blue-600/20 rounded-2xl flex items-center justify-center border border-blue-500/30">
                <Database className="h-6 w-6 text-blue-500" />
            </div>
            <h1 className="text-5xl xl:text-6xl font-black text-white tracking-tighter leading-[1.1]">
              INTELLIGENT <br />
              <span className="text-blue-500">ESG DATA</span> <br />
              SOLUTIONS.
            </h1>
            <p className="text-slate-400 text-xl max-w-md font-medium leading-relaxed border-l-2 border-slate-800 pl-6 italic">
              "The future of corporate sustainability is built on precision and transparency."
            </p>
          </div>

          <div className="flex items-center gap-4 text-slate-500 font-bold text-xs uppercase tracking-[0.3em]">
            <ShieldCheck className="h-4 w-4 text-blue-500" /> Secure Protocol v4.2
          </div>
        </div>

        {/* --- RIGHT SIDE: REFINED GLASS CARD --- */}
        <div className="flex justify-center lg:justify-end animate-in fade-in zoom-in duration-700">
          <div className="w-full max-w-[450px] bg-slate-900/40 backdrop-blur-2xl border border-slate-800 rounded-[2.5rem] p-10 shadow-2xl relative">
            
            {/* Logo */}
            <div className="mb-10 flex justify-center lg:justify-start">
              <img 
                src="https://www.recyglo.com/_next/image?url=%2Flogo%2Frecyglo.png&w=384&q=75" 
                alt="RecyGlo" 
                className="h-10 w-auto brightness-0 invert opacity-90" 
              />
            </div>

            <div className="space-y-2 mb-8">
              <h2 className="text-2xl font-bold text-white tracking-tight">Access Portal</h2>
              <p className="text-slate-500 text-sm font-medium">Verify your credentials to enter the workspace.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Account Email</Label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-600 group-focus-within:text-blue-500 transition-colors" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@recyglo.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-14 pl-12 bg-slate-950/50 border-slate-800 rounded-2xl text-white placeholder:text-slate-700 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <Label htmlFor="password" title="Password" className="text-[10px] font-black uppercase tracking-widest text-slate-500">Security Key</Label>
                  <Link to="#" className="text-[10px] font-black text-blue-500 hover:text-blue-400">Recovery</Link>
                </div>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-600 group-focus-within:text-blue-500 transition-colors" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-14 pl-12 bg-slate-950/50 border-slate-800 rounded-2xl text-white placeholder:text-slate-700 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:border-transparent transition-all"
                  />
                </div>
              </div>

              {error && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold text-center italic animate-in shake duration-300">
                  {error}
                </div>
              )}

              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center gap-3"
              >
                {isLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <>
                    ENTER WORKSPACE
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-10 pt-6 border-t border-slate-800 flex justify-center">
              <div className="flex items-center gap-2 text-[9px] font-black text-slate-600 uppercase tracking-[0.3em]">
                <ShieldCheck className="h-3 w-3" /> End-to-End Encrypted
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;