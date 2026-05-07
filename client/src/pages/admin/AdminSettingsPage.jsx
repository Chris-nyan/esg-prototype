import React, { useState } from 'react';
import axios from 'axios';
import { 
  ShieldCheck, Lock, Mail, Loader2, Save, 
  CheckCircle2, AlertCircle, KeyRound, Fingerprint, UserCog,
  Terminal, ShieldAlert
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const AdminSettingsPage = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [formData, setFormData] = useState({
    email: localStorage.getItem('userEmail') || 'admin@recyglo.com',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
    if (message.text) setMessage({ type: '', text: '' });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      return setMessage({ type: 'error', text: 'New passwords do not match' });
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${import.meta.env.VITE_API_URL}/api/auth/update-profile`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setMessage({ type: 'success', text: 'Root credentials updated successfully.' });
      localStorage.setItem('userEmail', formData.email);
      setFormData({ ...formData, currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'System override failed.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-1000 text-left pb-20 pt-4">
      
      {/* --- ADVANCED HEADER --- */}
      <div className="bg-slate-900 rounded-[2rem] p-8 md:p-12 text-white relative overflow-hidden shadow-2xl">
        <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
                <div className="px-3 py-1 bg-blue-500 rounded-md text-[10px] font-black uppercase tracking-widest">System Level 0</div>
                <div className="h-1 w-1 rounded-full bg-slate-500" />
                <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Root Configuration</div>
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase italic leading-none">
                Admin <span className="text-blue-500">Security</span> Center
            </h1>
            <p className="text-slate-400 mt-4 max-w-md font-medium">
                Manage global administrative access and verify system-wide security protocols.
            </p>
        </div>
        {/* Background Decorative Icon */}
        <Terminal className="absolute -right-10 -bottom-10 h-64 w-64 text-slate-800/50 -rotate-12 pointer-events-none" />
      </div>

      <form onSubmit={handleUpdate} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* --- LEFT COLUMN: IDENTITY --- */}
        <div className="lg:col-span-1 space-y-6">
            <div className="p-8 bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm">
                <div className="h-12 w-12 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center mb-6">
                    <UserCog className="h-6 w-6 text-blue-600" />
                </div>
                <h2 className="text-xl font-bold dark:text-white mb-2">Primary Identity</h2>
                <p className="text-sm text-slate-500 mb-8 leading-relaxed">The main email used for system recovery and root login.</p>
                
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email" className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Admin Email</Label>
                        <Input 
                            id="email" 
                            type="email" 
                            value={formData.email} 
                            onChange={handleChange}
                            className="h-14 bg-slate-50 dark:bg-slate-950 border-none rounded-xl font-bold dark:text-white focus-visible:ring-2 focus-visible:ring-blue-500" 
                        />
                    </div>
                </div>
            </div>

            <div className="p-6 bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-100 dark:border-amber-900/30 flex gap-4">
                <ShieldAlert className="h-6 w-6 text-amber-600 shrink-0" />
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400 leading-relaxed">
                    Changing these settings affects all administrative panels. Ensure the new email is verified.
                </p>
            </div>
        </div>

        {/* --- RIGHT COLUMN: SECURITY --- */}
        <Card className="lg:col-span-2 border-none bg-white dark:bg-slate-900 rounded-[2rem] shadow-sm overflow-hidden">
            <div className="p-8 md:p-10 space-y-10">
                <div className="flex items-start justify-between">
                    <div className="space-y-1">
                        <h2 className="text-2xl font-black dark:text-white uppercase tracking-tight">Security Protocol</h2>
                        <p className="text-slate-500 text-sm">Update root password and encryption triggers.</p>
                    </div>
                    <Fingerprint className="h-10 w-10 text-slate-200 dark:text-slate-800" />
                </div>

                <div className="space-y-8">
                    {/* Current Password Field */}
                    <div className="space-y-3">
                        <Label htmlFor="currentPassword" className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Authorize with Current Password</Label>
                        <div className="relative group">
                            <Lock className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                            <Input 
                                id="currentPassword" 
                                type="password" 
                                placeholder="••••••••••••"
                                value={formData.currentPassword}
                                onChange={handleChange}
                                className="h-16 pl-14 bg-slate-50 dark:bg-slate-950 border-2 border-transparent focus-visible:border-blue-500/30 rounded-2xl text-lg dark:text-white transition-all" 
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <Label htmlFor="newPassword" className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">New Root Password</Label>
                            <Input 
                                id="newPassword" 
                                type="password" 
                                placeholder="New hash"
                                value={formData.newPassword}
                                onChange={handleChange}
                                className="h-16 bg-slate-50 dark:bg-slate-950 border-none rounded-2xl text-lg dark:text-white" 
                            />
                        </div>
                        <div className="space-y-3">
                            <Label htmlFor="confirmPassword" className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Confirm Hash</Label>
                            <Input 
                                id="confirmPassword" 
                                type="password" 
                                placeholder="Repeat hash"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                className="h-16 bg-slate-50 dark:bg-slate-950 border-none rounded-2xl text-lg dark:text-white" 
                            />
                        </div>
                    </div>
                </div>

                {/* Feedback Message */}
                {message.text && (
                    <div className={cn(
                        "p-5 rounded-2xl flex items-center gap-4 font-bold text-sm animate-in zoom-in duration-300",
                        message.type === 'success' 
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900" 
                            : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400 border border-red-100 dark:border-red-900"
                    )}>
                        {message.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                        {message.text}
                    </div>
                )}

                <div className="pt-6 flex flex-col md:flex-row justify-between items-center gap-6 border-t border-slate-50 dark:border-slate-800/50">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-blue-500" /> Auth Token Required for Update
                    </p>
                    <Button 
                        type="submit" 
                        disabled={isSubmitting}
                        className="w-full md:w-auto h-16 px-12 bg-slate-900 hover:bg-black dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-2xl font-black text-lg shadow-xl transition-all active:scale-95 flex gap-3"
                    >
                        {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : <Save className="h-6 w-6" />}
                        {isSubmitting ? "Processing..." : "Commit Changes"}
                    </Button>
                </div>
            </div>
        </Card>
      </form>
    </div>
  );
};

export default AdminSettingsPage;