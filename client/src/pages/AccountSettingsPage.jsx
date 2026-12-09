import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  User, Shield, Lock, Mail, Loader2, Save, 
  CheckCircle2, AlertCircle, Eye, KeyRound, Fingerprint 
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import CompanyLogoUploader from "@/components/common/CompanyLogoUploader";

const AccountSettingsPage = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const isCompanyAdmin = localStorage.getItem('userRole') === 'COMPANY_ADMIN';
  const [companyLogo, setCompanyLogo] = useState(null);

  useEffect(() => {
    if (!isCompanyAdmin) return;
    axios.get(`${import.meta.env.VITE_API_URL}/api/billing/status`)
      .then(res => setCompanyLogo(res.data.logoUrl || null))
      .catch(() => {});
  }, [isCompanyAdmin]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [formData, setFormData] = useState({
    email: localStorage.getItem('userEmail') || '',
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
    if (activeTab === 'security' && formData.newPassword !== formData.confirmPassword) {
      return setMessage({ type: 'error', text: 'New passwords do not match' });
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${import.meta.env.VITE_API_URL}/api/auth/update-profile`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setMessage({ type: 'success', text: 'Settings updated successfully!' });
      localStorage.setItem('userEmail', formData.email);
      setFormData({ ...formData, currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Update failed' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-1000 text-left pb-20 pt-6">
      
      {/* Header Section */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
            <div className="h-10 w-2 bg-blue-600 rounded-full" />
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">
              Settings
            </h1>
        </div>
        <p className="text-slate-500 dark:text-slate-400 font-medium text-lg ml-5">
          Manage your account identity and digital security.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* Modern Sidebar Navigation */}
        <div className="lg:col-span-3 flex flex-col gap-1">
          <button 
            onClick={() => { setActiveTab('profile'); setMessage({type:'',text:''}); }}
            className={cn(
              "group relative flex items-center gap-4 px-6 py-4 rounded-2xl font-bold transition-all overflow-hidden",
              activeTab === 'profile' 
                ? "bg-blue-600/10 text-blue-600 dark:text-blue-400 shadow-sm" 
                : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-600"
            )}
          >
            {activeTab === 'profile' && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-600" />}
            <User className={cn("h-5 w-5", activeTab === 'profile' ? "text-blue-600" : "text-slate-400 group-hover:scale-110 transition-transform")} />
            Profile Info
          </button>

          <button 
            onClick={() => { setActiveTab('security'); setMessage({type:'',text:''}); }}
            className={cn(
              "group relative flex items-center gap-4 px-6 py-4 rounded-2xl font-bold transition-all overflow-hidden",
              activeTab === 'security' 
                ? "bg-blue-600/10 text-blue-600 dark:text-blue-400 shadow-sm" 
                : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-600"
            )}
          >
            {activeTab === 'security' && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-600" />}
            <Shield className={cn("h-5 w-5", activeTab === 'security' ? "text-blue-600" : "text-slate-400 group-hover:scale-110 transition-transform")} />
            Security
          </button>
        </div>

        {/* Form Area */}
        <div className="lg:col-span-9">
          <Card className="border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none bg-white dark:bg-[#0B1120] rounded-[2.5rem] border-none outline outline-1 outline-slate-100 dark:outline-slate-800 overflow-hidden">
            <form onSubmit={handleUpdate}>
              
              {activeTab === 'profile' && (
                <div className="animate-in fade-in slide-in-from-right-8 duration-700">
                  <CardHeader className="p-10 pb-6">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-2xl">
                            <Mail className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                            <CardTitle className="text-2xl font-bold dark:text-white">Profile Details</CardTitle>
                            <CardDescription>Your email address is used for all notifications and login.</CardDescription>
                        </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-10 pt-4 space-y-8">
                    <div className="space-y-3">
                      <Label htmlFor="email" className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Current Email</Label>
                      <div className="group relative">
                        <Mail className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                        <Input 
                          id="email" 
                          type="email" 
                          value={formData.email} 
                          onChange={handleChange}
                          className="h-16 pl-14 bg-slate-50 dark:bg-slate-950/50 border-2 border-transparent focus-visible:border-blue-600/50 focus-visible:bg-white dark:focus-visible:bg-slate-950 rounded-2xl text-lg font-semibold dark:text-white transition-all shadow-inner" 
                        />
                      </div>
                    </div>
                  </CardContent>
                </div>
              )}

              {activeTab === 'security' && (
                <div className="animate-in fade-in slide-in-from-right-8 duration-700">
                  <CardHeader className="p-10 pb-6">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-2xl">
                            <Fingerprint className="h-6 w-6 text-amber-600" />
                        </div>
                        <div>
                            <CardTitle className="text-2xl font-bold dark:text-white">Access & Security</CardTitle>
                            <CardDescription>We recommend using a unique password to protect your data.</CardDescription>
                        </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-10 pt-4 space-y-8">
                    <div className="space-y-3">
                      <Label htmlFor="currentPassword" className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Current Password</Label>
                      <div className="group relative">
                        <KeyRound className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                        <Input 
                          id="currentPassword" 
                          type="password" 
                          placeholder="Verify current password"
                          value={formData.currentPassword}
                          onChange={handleChange}
                          className="h-16 pl-14 bg-slate-50 dark:bg-slate-950/50 border-2 border-transparent focus-visible:border-blue-600/50 focus-visible:bg-white dark:focus-visible:bg-slate-950 rounded-2xl text-lg dark:text-white shadow-inner" 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-slate-50 dark:border-slate-800">
                      <div className="space-y-3">
                        <Label htmlFor="newPassword" className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 ml-1">New Password</Label>
                        <Input 
                          id="newPassword" 
                          type="password" 
                          placeholder="Min. 8 characters"
                          value={formData.newPassword}
                          onChange={handleChange}
                          className="h-16 bg-slate-50 dark:bg-slate-950/50 border-2 border-transparent focus-visible:border-blue-600/50 rounded-2xl text-lg dark:text-white shadow-inner" 
                        />
                      </div>
                      <div className="space-y-3">
                        <Label htmlFor="confirmPassword" className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Confirm Identity</Label>
                        <Input 
                          id="confirmPassword" 
                          type="password" 
                          placeholder="Repeat password"
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          className="h-16 bg-slate-50 dark:bg-slate-950/50 border-2 border-transparent focus-visible:border-blue-600/50 rounded-2xl text-lg dark:text-white shadow-inner" 
                        />
                      </div>
                    </div>
                  </CardContent>
                </div>
              )}

              {/* Enhanced Status Messages */}
              {message.text && (
                <div className="px-10 mb-6">
                    <div className={cn(
                    "p-5 rounded-[1.5rem] flex items-center gap-4 font-bold text-base animate-in zoom-in duration-300",
                    message.type === 'success' 
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800" 
                        : "bg-red-50 text-red-700 border border-red-100 dark:bg-red-900/20 dark:border-red-800"
                    )}>
                    {message.type === 'success' ? <CheckCircle2 className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
                    {message.text}
                    </div>
                </div>
              )}

              <div className="p-10 pt-4 bg-slate-50/50 dark:bg-slate-900/30 flex justify-between items-center border-t border-slate-100 dark:border-slate-800">
                <p className="text-sm text-slate-400 font-medium italic hidden md:block">
                  Your security is our priority.
                </p>
                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="h-16 px-12 bg-blue-600 hover:bg-blue-700 text-white rounded-3xl font-black text-xl shadow-xl shadow-blue-500/30 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="animate-spin h-6 w-6" />
                  ) : (
                    <>
                        <Save className="mr-3 h-6 w-6" /> 
                        Apply Changes
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>

          {isCompanyAdmin && (
            <Card className="mt-8 border-none outline outline-1 outline-slate-100 dark:outline-slate-800 bg-white dark:bg-[#0B1120] rounded-[2rem] shadow-xl shadow-slate-200/40 dark:shadow-none">
              <CardContent className="p-8">
                <CompanyLogoUploader
                  basePath="/api/company"
                  logoUrl={companyLogo}
                  onChange={(url) => { setCompanyLogo(url); window.dispatchEvent(new Event('billing-updated')); }}
                />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccountSettingsPage;