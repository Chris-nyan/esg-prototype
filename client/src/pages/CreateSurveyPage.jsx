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
      alert(t('create_survey.alerts.fill_required'));
    }
  };

  const handleRemoveStakeholder = (indexToRemove) => {
    setStakeholders(stakeholders.filter((_, index) => index !== indexToRemove));
  };

  const handleContinue = async () => {
    if (stakeholders.length === 0) {
      alert(t('create_survey.alerts.add_one'));
      return;
    }
    setIsSaving(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}/stakeholders`, {
        stakeholders: stakeholders,
      });
      navigate(`/app/schedule-survey/${surveyId}`);
    } catch (error) {
      alert(t('create_survey.alerts.save_error'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{t('create_survey.title')}</h1>
        <p className="text-slate-500 mt-2">{t('create_survey.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-3 lg:sticky lg:top-24">
          <div className="relative flex flex-col gap-8">
            <div className="absolute left-[19px] top-10 bottom-10 w-[2px] bg-slate-200 z-0 hidden lg:block"></div>
            
            <div className="flex items-start gap-4 relative z-10">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 text-white font-bold shadow-lg shadow-blue-600/30 shrink-0 ring-4 ring-white">1</div>
              <div className="pt-2 text-left">
                <h3 className="font-bold text-blue-700 text-lg leading-none">{t('create_survey.stepper.step1_title')}</h3>
                <p className="text-sm text-slate-500 mt-1.5 font-medium">{t('create_survey.stepper.step1_desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-4 relative z-10 opacity-50">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-200 text-slate-600 font-bold shrink-0 ring-4 ring-white">2</div>
              <div className="pt-2 text-left">
                <h3 className="font-bold text-slate-700 text-lg leading-none">{t('create_survey.stepper.step2_title')}</h3>
                <p className="text-sm text-slate-500 mt-1.5 font-medium">{t('create_survey.stepper.step2_desc')}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-9 space-y-6">
          <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-left">
                  <CardTitle className="text-xl text-slate-800 flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-blue-600" /> {t('create_survey.form.title')}
                  </CardTitle>
                  <CardDescription className="mt-1 text-slate-500">
                    {t('create_survey.form.description')}
                  </CardDescription>
                </div>
                <Button variant="outline" className="shrink-0 bg-white border-slate-200 text-slate-700 hover:text-blue-700 hover:bg-blue-50 font-semibold rounded-xl">
                  <Upload className="h-4 w-4 mr-2" /> {t('create_survey.form.bulk_upload')}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 mb-8 text-left">
                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <User className="h-4 w-4 text-slate-400" /> {t('create_survey.form.label_name')}
                  </Label>
                  <Input placeholder={t('create_survey.form.placeholder_name')} value={name} onChange={e => setName(e.target.value)} className="rounded-xl h-11" />
                </div>
                
                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <Mail className="h-4 w-4 text-slate-400" /> {t('create_survey.form.label_email')}
                  </Label>
                  <Input type="email" placeholder={t('create_survey.form.placeholder_email')} value={email} onChange={e => setEmail(e.target.value)} className="rounded-xl h-11" />
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-slate-400" /> {t('create_survey.form.label_org')}
                  </Label>
                  <Input placeholder={t('create_survey.form.placeholder_org')} value={organization} onChange={e => setOrganization(e.target.value)} className="rounded-xl h-11" />
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <Briefcase className="h-4 w-4 text-slate-400" /> {t('create_survey.form.label_role')}
                  </Label>
                  <Input placeholder={t('create_survey.form.placeholder_role')} value={role} onChange={e => setRole(e.target.value)} className="rounded-xl h-11" />
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold">{t('create_survey.form.label_category')}</Label>
                  <Select onValueChange={setCategory} value={category}>
                    <SelectTrigger className="rounded-xl h-11">
                      <SelectValue placeholder={t('create_survey.form.placeholder_category')} />
                    </SelectTrigger>
                    <SelectContent>
                      {stakeholderCategories.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-700 font-semibold text-slate-400">{t('create_survey.form.label_classification')}</Label>
                  <div className="h-11 flex items-center px-4 bg-slate-50/50 border border-slate-200 rounded-xl">
                    {externalStatus ? (
                      <span className={cn(
                        "px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider",
                        externalStatus === 'Internal' ? "bg-indigo-100 text-indigo-700" : "bg-emerald-100 text-emerald-700"
                      )}>
                        {externalStatus === 'Internal' ? t('create_survey.form.internal') : t('create_survey.form.external')}
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400 italic">{t('create_survey.form.classification_auto')}</span>
                    )}
                  </div>
                </div>
              </div>

              <Button className="w-full h-11 bg-slate-900 text-white rounded-xl" onClick={handleAddStakeholder}>
                <UserPlus className="mr-2 h-4 w-4" /> {t('create_survey.form.add_button')}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4 px-6 flex flex-row items-center justify-between">
              <CardTitle className="text-lg text-slate-800 flex items-center gap-2">
                <Users className="h-5 w-5 text-slate-500" /> {t('create_survey.roster.title')}
              </CardTitle>
              <div className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full">
                {stakeholders.length} {t('create_survey.roster.added_count')}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {stakeholders.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-slate-500 py-16 px-4 text-center">
                  <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mb-3"><Users className="h-8 w-8 text-slate-300" /></div>
                  <p className="font-semibold text-slate-700">{t('create_survey.roster.empty_title')}</p>
                  <p className="text-sm mt-1 max-w-sm">{t('create_survey.roster.empty_desc')}</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto">
                  {stakeholders.map((s, i) => {
                    const initials = (s.name || s.email).substring(0, 2).toUpperCase();
                    return (
                      <div key={i} className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors group">
                        <div className="flex items-center gap-4 overflow-hidden text-left">
                          <div className="w-10 h-10 shrink-0 bg-blue-50 border border-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-sm">{initials}</div>
                          <div className="flex flex-col truncate">
                            <span className="font-bold text-slate-900 text-sm truncate">{s.name}</span>
                            <span className="text-xs text-slate-500 truncate">{s.email}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          <div className="hidden sm:flex flex-col items-end mr-4">
                            <span className="text-xs font-semibold text-slate-700">{s.role} at {s.organization}</span>
                            <span className="text-[10px] uppercase font-bold text-slate-400 mt-0.5">{s.category}</span>
                          </div>
                          <Button variant="ghost" size="icon" className="hover:text-red-600 rounded-lg" onClick={() => handleRemoveStakeholder(i)}>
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

          <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200">
            <Button variant="ghost" className="rounded-xl" onClick={() => navigate('/app/surveys')}>
              <ArrowLeft className="h-4 w-4 mr-2" /> {t('create_survey.actions.cancel')}
            </Button>
            <Button onClick={handleContinue} disabled={stakeholders.length === 0 || isSaving} className="bg-blue-600 text-white rounded-xl h-11 px-6 shadow-md">
              {isSaving ? t('create_survey.actions.saving') : (
                <>{t('create_survey.actions.continue')} <ArrowRight className="h-4 w-4 ml-2" /></>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateSurveyPage;