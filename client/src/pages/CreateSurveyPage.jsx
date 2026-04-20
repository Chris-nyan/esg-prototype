import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Upload, 
  Trash2, 
  Users, 
  UserPlus, 
  Building2, 
  Briefcase, 
  Mail, 
  ArrowRight,
  User,
  ArrowLeft
} from 'lucide-react';
import { cn } from '@/lib/utils';

// --- This is the data structure for categories ---
const stakeholderCategories = [
  { value: 'Executive Committee', label: 'Executive Committee', type: 'Internal' },
  { value: 'Employees', label: 'Employees', type: 'Internal' },
  { value: 'Board of Directors', label: 'Board of Directors', type: 'Internal' },
  { value: 'Investors & Shareholders', label: 'Investors & Shareholders', type: 'External' },
  { value: 'Suppliers & Contractors', label: 'Suppliers & Contractors', type: 'External' },
  { value: 'Government', label: 'Government', type: 'External' },
  { value: 'Customers', label: 'Customers', type: 'External' },
];

const CreateSurveyPage = () => {
  const navigate = useNavigate();
  const { surveyId } = useParams();
  const [stakeholders, setStakeholders] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  
  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState('');
  const [category, setCategory] = useState('');
  
  // --- Derived automatically ---
  const externalStatus = stakeholderCategories.find(c => c.value === category)?.type || '';

  const handleAddStakeholder = () => {
    if (name && email && organization && role && category) {
      const newStakeholder = { 
        name, 
        email, 
        organization, 
        role, 
        category, 
        external: externalStatus // Use the derived status
      };
      setStakeholders([...stakeholders, newStakeholder]);
      // Clear form
      setName(''); setEmail(''); setOrganization(''); setRole(''); setCategory('');
    } else {
      alert('Please fill all required fields');
    }
  };

  const handleRemoveStakeholder = (indexToRemove) => {
    setStakeholders(stakeholders.filter((_, index) => index !== indexToRemove));
  };

  const handleContinue = async () => {
    if (stakeholders.length === 0) {
      alert("Please add at least one stakeholder.");
      return;
    }
    setIsSaving(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}/stakeholders`, {
        stakeholders: stakeholders,
      });
      navigate(`/app/schedule-survey/${surveyId}`);
    } catch (error) {
      console.error("Failed to save stakeholders:", error);
      alert("Error: Could not save stakeholders.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Survey Setup</h1>
        <p className="text-slate-500 mt-2">Configure your participants and schedule your materiality assessment.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Premium Stepper */}
        <div className="lg:col-span-3 lg:sticky lg:top-24">
          <div className="relative flex flex-col gap-8">
            {/* Background connecting line */}
            <div className="absolute left-[19px] top-10 bottom-10 w-[2px] bg-slate-200 z-0 hidden lg:block"></div>
            
            {/* Step 1: Active */}
            <div className="flex items-start gap-4 relative z-10">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 text-white font-bold shadow-lg shadow-blue-600/30 shrink-0 ring-4 ring-white">
                1
              </div>
              <div className="pt-2">
                <h3 className="font-bold text-blue-700 text-lg leading-none">Participants</h3>
                <p className="text-sm text-slate-500 mt-1.5 font-medium">Add internal & external stakeholders</p>
              </div>
            </div>

            {/* Step 2: Inactive */}
            <div className="flex items-start gap-4 relative z-10 opacity-50">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-200 text-slate-600 font-bold shrink-0 ring-4 ring-white">
                2
              </div>
              <div className="pt-2">
                <h3 className="font-bold text-slate-700 text-lg leading-none">Schedule</h3>
                <p className="text-sm text-slate-500 mt-1.5 font-medium">Set dates & automated reminders</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Content */}
        <div className="lg:col-span-9 space-y-6">
          
          {/* Add Stakeholder Card */}
          <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-xl text-slate-800 flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-blue-600" /> Add New Participant
                  </CardTitle>
                  <CardDescription className="mt-1 text-slate-500">
                    Manually enter a stakeholder's details below.
                  </CardDescription>
                </div>
                <Button variant="outline" className="shrink-0 bg-white border-slate-200 text-slate-700 hover:text-blue-700 hover:bg-blue-50 font-semibold rounded-xl">
                  <Upload className="h-4 w-4 mr-2" /> Bulk Upload CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 mb-8">
                
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <User className="h-4 w-4 text-slate-400" /> Full Name *
                  </Label>
                  <Input 
                    id="name" 
                    placeholder="e.g. Jane Doe" 
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <Mail className="h-4 w-4 text-slate-400" /> Email Address *
                  </Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="name@company.com" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="organization" className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-slate-400" /> Organization *
                  </Label>
                  <Input 
                    id="organization" 
                    placeholder="e.g. RecyGlo" 
                    value={organization} 
                    onChange={e => setOrganization(e.target.value)} 
                    className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role" className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <Briefcase className="h-4 w-4 text-slate-400" /> Job Role *
                  </Label>
                  <Input 
                    id="role" 
                    placeholder="e.g. Sustainability Lead" 
                    value={role} 
                    onChange={e => setRole(e.target.value)} 
                    className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category" className="text-slate-700 font-semibold">Stakeholder Category *</Label>
                  <Select onValueChange={setCategory} value={category}>
                    <SelectTrigger className="bg-slate-50 border-slate-200 focus:ring-blue-600 rounded-xl h-11">
                      <SelectValue placeholder="Select a category..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white shadow-xl border border-slate-200 rounded-xl">
                      {stakeholderCategories.map(cat => (
                        <SelectItem key={cat.value} value={cat.value} className="cursor-pointer hover:bg-slate-50">
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold text-slate-400">Classification</Label>
                  <div className="h-11 flex items-center px-4 bg-slate-50/50 border border-slate-200 rounded-xl">
                    {externalStatus ? (
                      <span className={cn(
                        "px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider",
                        externalStatus === 'Internal' ? "bg-indigo-100 text-indigo-700" : "bg-emerald-100 text-emerald-700"
                      )}>
                        {externalStatus} Stakeholder
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400 italic">Auto-assigned based on category</span>
                    )}
                  </div>
                </div>

              </div>

              <Button 
                className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl transition-all" 
                onClick={handleAddStakeholder}
              >
                <UserPlus className="mr-2 h-4 w-4" /> Add Participant to Roster
              </Button>
            </CardContent>
          </Card>

          {/* Roster Card */}
          <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4 px-6 flex flex-row items-center justify-between">
              <CardTitle className="text-lg text-slate-800 flex items-center gap-2">
                <Users className="h-5 w-5 text-slate-500" /> 
                Participant Roster
              </CardTitle>
              <div className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full">
                {stakeholders.length} Added
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {stakeholders.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-slate-500 py-16 px-4 text-center">
                  <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                    <Users className="h-8 w-8 text-slate-300" />
                  </div>
                  <p className="font-semibold text-slate-700">No participants added yet</p>
                  <p className="text-sm mt-1 max-w-sm">Use the form above to add stakeholders or bulk upload a CSV file.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto">
                  {stakeholders.map((s, i) => {
                    const initials = (s.name || s.email).substring(0, 2).toUpperCase();
                    return (
                      <div key={i} className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors group">
                        <div className="flex items-center gap-4 overflow-hidden">
                          {/* Avatar */}
                          <div className="w-10 h-10 shrink-0 bg-blue-50 border border-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-sm">
                            {initials}
                          </div>
                          {/* Info */}
                          <div className="flex flex-col truncate">
                            <span className="font-bold text-slate-900 text-sm truncate">{s.name}</span>
                            <span className="text-xs text-slate-500 truncate">{s.email}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          {/* Category Badge - Hidden on very small screens */}
                          <div className="hidden sm:flex flex-col items-end mr-4">
                            <span className="text-xs font-semibold text-slate-700">{s.role} at {s.organization}</span>
                            <span className="text-[10px] uppercase font-bold text-slate-400 mt-0.5">{s.category}</span>
                          </div>
                          
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" 
                            onClick={() => handleRemoveStakeholder(i)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bottom Actions */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200">
            <Button 
              variant="ghost" 
              className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl" 
              onClick={() => navigate('/app/surveys')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" /> Cancel & Return
            </Button>
            <Button 
              onClick={handleContinue} 
              disabled={stakeholders.length === 0 || isSaving}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl h-11 px-6 shadow-md shadow-blue-600/20 transition-all"
            >
              {isSaving ? 'Saving...' : (
                <>Continue to Schedule <ArrowRight className="h-4 w-4 ml-2" /></>
              )}
            </Button>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default CreateSurveyPage;