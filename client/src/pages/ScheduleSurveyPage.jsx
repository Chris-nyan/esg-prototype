/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslate } from "@/hooks/useTranslate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Rocket, 
  ArrowLeft, 
  CheckCircle2, 
  Mail, 
  PenTool, 
  Eye, 
  Send
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ScheduleSurveyPage = () => {
  const t = useTranslate();
  const { surveyId } = useParams();
  const navigate = useNavigate();

  const [emailSubject, setEmailSubject] = useState('');
  const [emailHeadline, setEmailHeadline] = useState('');
  const [emailContent, setEmailContent] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);

  // Initialize with translated default values once t is ready
  useEffect(() => {
    setEmailSubject(t('schedule.config.default_subject'));
    setEmailHeadline(t('schedule.config.default_headline'));
    setEmailContent(t('schedule.config.default_body'));
  }, [t]);

  const handleLaunchSurvey = async () => {
    if (!emailSubject || !emailHeadline || !emailContent) {
      alert(t('schedule.actions.fill_required') || "Please fill all required fields.");
      return;
    }
    setIsLaunching(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}/launch`, {
        emailSubject,
        emailHeadline,
        emailContent,
      });
      alert(t('schedule.actions.success') || "Survey launched successfully!");
      navigate('/app/surveys');
    } catch (error) {
      console.error("Failed to launch survey:", error);
      alert(t('schedule.actions.error') || "Failed to launch survey.");
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto transition-colors duration-300">
      
      {/* Header */}
      <div className="text-left">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">{t('schedule.title') || "Schedule Survey"}</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2">{t('schedule.subtitle') || "Configure the email message."}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Stepper */}
        <div className="lg:col-span-3 lg:sticky lg:top-24">
          <div className="relative flex flex-col gap-8">
            <div className="absolute left-[19px] top-10 bottom-10 w-[2px] bg-slate-200 dark:bg-slate-800 z-0 hidden lg:block transition-colors"></div>
            
            <div className="flex items-start gap-4 relative z-10">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 shadow-sm shrink-0 ring-4 ring-white dark:ring-slate-950 transition-colors">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="pt-2 text-left">
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg leading-none">{t('schedule.stepper.step1_title') || "Roster"}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">{t('schedule.stepper.step1_desc') || "Add participants"}</p>
              </div>
            </div>

            <div className="flex items-start gap-4 relative z-10">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 dark:bg-blue-500 text-white font-bold shadow-lg shadow-blue-600/30 shrink-0 ring-4 ring-white dark:ring-slate-950 transition-colors">2</div>
              <div className="pt-2 text-left">
                <h3 className="font-bold text-blue-700 dark:text-blue-400 text-lg leading-none">{t('schedule.stepper.step2_title') || "Schedule"}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">{t('schedule.stepper.step2_desc') || "Set emails"}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Content */}
        <div className="lg:col-span-9">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            
            {/* Config Form */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 overflow-hidden h-fit transition-colors">
              <CardHeader className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 pb-5 text-left transition-colors">
                <CardTitle className="text-xl text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <PenTool className="h-5 w-5 text-blue-600 dark:text-blue-400" /> {t('schedule.config.title') || "Email Configuration"}
                </CardTitle>
                <CardDescription className="mt-1 text-slate-500 dark:text-slate-400">
                  {t('schedule.config.description') || "Customize the subject and body."}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-5 text-left">
                <div className="space-y-2">
                  <Label htmlFor="subject" className="text-slate-700 dark:text-slate-300 font-semibold">{t('schedule.config.label_subject') || "Subject Line"}</Label>
                  <Input id="subject" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="headline" className="text-slate-700 dark:text-slate-300 font-semibold">{t('schedule.config.label_headline') || "Headline"}</Label>
                  <Input id="headline" value={emailHeadline} onChange={(e) => setEmailHeadline(e.target.value)} className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="content" className="text-slate-700 dark:text-slate-300 font-semibold">{t('schedule.config.label_body') || "Email Body"}</Label>
                  <Textarea id="content" rows={8} value={emailContent} onChange={(e) => setEmailContent(e.target.value)} className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl min-h-[200px] transition-colors" />
                </div>
              </CardContent>
            </Card>

            {/* Preview */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 overflow-hidden h-fit sticky top-24 transition-colors">
              <CardHeader className="border-b border-slate-200/60 dark:border-slate-800 pb-4 pt-5 px-6 bg-white dark:bg-slate-900 flex flex-row items-center justify-between transition-colors">
                <CardTitle className="text-lg text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Eye className="h-5 w-5 text-slate-400 dark:text-slate-500" /> {t('schedule.preview.title') || "Preview"}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden text-left transition-colors">
                  <div className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 space-y-2 transition-colors">
                    <div className="flex gap-3 text-sm">
                      <span className="text-slate-400 dark:text-slate-500 font-medium w-12 shrink-0">{t('schedule.preview.from') || "From:"}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-blue-500 dark:text-blue-400" /> {t('schedule.preview.sender') || "ESG Platform"}
                      </span>
                    </div>
                    <div className="flex gap-3 text-sm">
                      <span className="text-slate-400 dark:text-slate-500 font-medium w-12 shrink-0">{t('schedule.preview.subject') || "Subject:"}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-200">{emailSubject || (t('schedule.preview.no_subject') || "No Subject")}</span>
                    </div>
                  </div>
                  <div className="p-6 md:p-8">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6 leading-tight">
                      {emailHeadline || (t('schedule.preview.no_headline') || "No Headline")}
                    </h2>
                    <div className="text-slate-700 dark:text-slate-300 text-[15px] leading-relaxed whitespace-pre-wrap">
                      {emailContent || (t('schedule.preview.no_content') || "No Content")}
                    </div>
                    <div className="mt-8">
                      <div className="inline-flex items-center justify-center h-12 px-6 rounded-lg bg-blue-600 dark:bg-blue-500 text-white font-semibold cursor-not-allowed opacity-90 transition-colors">
                        {t('schedule.preview.button') || "Start Survey"}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 gap-4 transition-colors">
            <Button variant="ghost" className="rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors" onClick={() => navigate(`/app/create-survey/${surveyId}`)}>
              <ArrowLeft className="h-4 w-4 mr-2" /> {t('schedule.actions.back') || "Back"}
            </Button>
            <Button 
              onClick={handleLaunchSurvey} 
              disabled={isLaunching}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold rounded-xl h-11 px-8 shadow-md transition-colors"
            >
              {isLaunching ? (t('schedule.actions.launching') || "Launching...") : (
                <>
                  <Rocket className="h-4 w-4 mr-2" /> 
                  {t('schedule.actions.launch') || "Launch Survey"}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScheduleSurveyPage;