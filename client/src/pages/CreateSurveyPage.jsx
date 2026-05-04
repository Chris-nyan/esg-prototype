/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { useTranslate } from "@/hooks/useTranslate";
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
  const t = useTranslate();
  const navigate = useNavigate();
  const { surveyId } = useParams();
  const [stakeholders, setStakeholders] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState('');
  const [category, setCategory] = useState('');
  
  const externalStatus = stakeholderCategories.find(c => c.value === category)?.type || '';

  const handleAddStakeholder = () => {
    if (name && email && organization && role && category) {
      const newStakeholder = { 
        name, email, organization, role, category, 
        external: externalStatus 
      };
      setStakeholders([...stakeholders, newStakeholder]);
      setName(''); setEmail(''); setOrganization(''); setRole(''); setCategory('');
    } else {
      alert(t('create_survey.alerts.fill_required') || "Please fill all required fields.");
    }
  };

  const handleRemoveStakeholder = (indexToRemove) => {
    setStakeholders(stakeholders.filter((_, index) => index !== indexToRemove));
  };

  const handleContinue = async () => {
    if (stakeholders.length === 0) {
      alert(t('create_survey.alerts.add_one') || "Add at least one stakeholder.");
      return;
    }
    setIsSaving(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}/stakeholders`, {
        stakeholders: stakeholders,
      });
      navigate(`/app/schedule-survey/${surveyId}`);
    } catch (error) {
      alert(t('create_survey.alerts.save_error') || "Failed to save.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto transition-colors duration-300">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">{t('create_survey.title') || "Add Stakeholders"}</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2">{t('create_survey.subtitle') || "Build your survey roster."}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Stepper Sidebar */}
        <div className="lg:col-span-3 lg:sticky lg:top-24">
          <div className="relative flex flex-col gap-8">
            <div className="absolute left-[19px] top-10 bottom-10 w-[2px] bg-slate-200 dark:bg-slate-800 z-0 hidden lg:block transition-colors"></div>
            
            <div className="flex items-start gap-4 relative z-10">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 dark:bg-blue-500 text-white font-bold shadow-lg shadow-blue-600/30 shrink-0 ring-4 ring-white dark:ring-slate-950 transition-colors">1</div>
              <div className="pt-2 text-left">
                <h3 className="font-bold text-blue-700 dark:text-blue-400 text-lg leading-none">{t('create_survey.stepper.step1_title') || "Roster"}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">{t('create_survey.stepper.step1_desc') || "Add participants"}</p>
              </div>
            </div>

            <div className="flex items-start gap-4 relative z-10 opacity-50">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold shrink-0 ring-4 ring-white dark:ring-slate-950 transition-colors">2</div>
              <div className="pt-2 text-left">
                <h3 className="font-bold text-slate-700 dark:text-slate-300 text-lg leading-none">{t('create_survey.stepper.step2_title') || "Schedule"}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-500 mt-1.5 font-medium">{t('create_survey.stepper.step2_desc') || "Set emails"}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-9 space-y-6">
          {/* Form Card */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden bg-white dark:bg-slate-900 transition-colors">
            <CardHeader className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 pb-5 transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-left">
                  <CardTitle className="text-xl text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-blue-600 dark:text-blue-400" /> {t('create_survey.form.title') || "Add New Stakeholder"}
                  </CardTitle>
                  <CardDescription className="mt-1 text-slate-500 dark:text-slate-400">
                    {t('create_survey.form.description') || "Enter their details below."}
                  </CardDescription>
                </div>
                <Button variant="outline" className="shrink-0 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 font-semibold rounded-xl transition-colors">
                  <Upload className="h-4 w-4 mr-2" /> {t('create_survey.form.bulk_upload') || "Bulk Upload"}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 mb-8 text-left">
                <div className="space-y-2">
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                    <User className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {t('create_survey.form.label_name') || "Full Name"}
                  </Label>
                  <Input placeholder={t('create_survey.form.placeholder_name') || "e.g. John Doe"} value={name} onChange={e => setName(e.target.value)} className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" />
                </div>
                
                <div className="space-y-2">
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                    <Mail className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {t('create_survey.form.label_email') || "Email Address"}
                  </Label>
                  <Input type="email" placeholder={t('create_survey.form.placeholder_email') || "john@example.com"} value={email} onChange={e => setEmail(e.target.value)} className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" />
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {t('create_survey.form.label_org') || "Organization"}
                  </Label>
                  <Input placeholder={t('create_survey.form.placeholder_org') || "Company Name"} value={organization} onChange={e => setOrganization(e.target.value)} className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" />
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                    <Briefcase className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {t('create_survey.form.label_role') || "Role"}
                  </Label>
                  <Input placeholder={t('create_survey.form.placeholder_role') || "Job Title"} value={role} onChange={e => setRole(e.target.value)} className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" />
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold">{t('create_survey.form.label_category') || "Category"}</Label>
                  <Select onValueChange={setCategory} value={category}>
                    <SelectTrigger className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus:ring-blue-600 dark:focus:ring-blue-500 rounded-xl h-11 transition-colors">
                      <SelectValue placeholder={t('create_survey.form.placeholder_category') || "Select category"} />
                    </SelectTrigger>
                    <SelectContent className="dark:bg-slate-900 dark:border-slate-800">
                      {stakeholderCategories.map(cat => (
                        <SelectItem key={cat.value} value={cat.value} className="dark:text-slate-200 dark:focus:bg-slate-800">{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 dark:text-slate-300 font-semibold text-slate-400 dark:text-slate-500">{t('create_survey.form.label_classification') || "Classification"}</Label>
                  <div className="h-11 flex items-center px-4 bg-slate-50/50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl transition-colors">
                    {externalStatus ? (
                      <span className={cn(
                        "px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition-colors",
                        externalStatus === 'Internal' 
                          ? "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400" 
                          : "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400"
                      )}>
                        {externalStatus === 'Internal' ? (t('create_survey.form.internal') || "Internal") : (t('create_survey.form.external') || "External")}
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400 dark:text-slate-600 italic">{t('create_survey.form.classification_auto') || "Auto-detected"}</span>
                    )}
                  </div>
                </div>
              </div>

              <Button className="w-full h-11 bg-slate-900 dark:bg-blue-600 text-white dark:hover:bg-blue-500 rounded-xl transition-colors" onClick={handleAddStakeholder}>
                <UserPlus className="mr-2 h-4 w-4" /> {t('create_survey.form.add_button') || "Add Stakeholder"}
              </Button>
            </CardContent>
          </Card>

          {/* Roster Card */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden bg-white dark:bg-slate-900 transition-colors">
            <CardHeader className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 py-4 px-6 flex flex-row items-center justify-between transition-colors">
              <CardTitle className="text-lg text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Users className="h-5 w-5 text-slate-500 dark:text-slate-400" /> {t('create_survey.roster.title') || "Roster"}
              </CardTitle>
              <div className="bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-400 text-xs font-bold px-3 py-1 rounded-full transition-colors">
                {stakeholders.length} {t('create_survey.roster.added_count') || "Added"}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {stakeholders.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 py-16 px-4 text-center transition-colors">
                  <div className="h-16 w-16 bg-slate-50 dark:bg-slate-800/50 rounded-full flex items-center justify-center mb-3 transition-colors"><Users className="h-8 w-8 text-slate-300 dark:text-slate-600" /></div>
                  <p className="font-semibold text-slate-700 dark:text-slate-300">{t('create_survey.roster.empty_title') || "No stakeholders yet"}</p>
                  <p className="text-sm mt-1 max-w-sm">{t('create_survey.roster.empty_desc') || "Add stakeholders above to populate this list."}</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[400px] overflow-y-auto transition-colors">
                  {stakeholders.map((s, i) => {
                    const initials = (s.name || s.email).substring(0, 2).toUpperCase();
                    return (
                      <div key={i} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                        <div className="flex items-center gap-4 overflow-hidden text-left">
                          <div className="w-10 h-10 shrink-0 bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center font-bold text-sm transition-colors">{initials}</div>
                          <div className="flex flex-col truncate">
                            <span className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate transition-colors">{s.name}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 truncate transition-colors">{s.email}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          <div className="hidden sm:flex flex-col items-end mr-4">
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors">{s.role} at {s.organization}</span>
                            <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 mt-0.5 transition-colors">{s.category}</span>
                          </div>
                          <Button variant="ghost" size="icon" className="text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors" onClick={() => handleRemoveStakeholder(i)}>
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

          {/* Footer Actions */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 transition-colors">
            <Button variant="ghost" className="rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors" onClick={() => navigate('/app/surveys')}>
              <ArrowLeft className="h-4 w-4 mr-2" /> {t('create_survey.actions.cancel') || "Cancel"}
            </Button>
            <Button onClick={handleContinue} disabled={stakeholders.length === 0 || isSaving} className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl h-11 px-6 shadow-md transition-colors">
              {isSaving ? (t('create_survey.actions.saving') || "Saving...") : (
                <>{t('create_survey.actions.continue') || "Continue"} <ArrowRight className="h-4 w-4 ml-2" /></>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateSurveyPage;