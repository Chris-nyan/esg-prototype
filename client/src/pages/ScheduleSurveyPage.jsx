import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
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
  const { surveyId } = useParams();
  const navigate = useNavigate();

  // The form fields are now pre-populated with professional placeholder text.
  const [emailSubject, setEmailSubject] = useState('Invitation to Participate: RecyGlo ESG Materiality Survey');
  const [emailHeadline, setEmailHeadline] = useState('Your Voice Matters: Help Shape Our Sustainability Priorities');
  const [emailContent, setEmailContent] = useState(
    `At RecyGlo, we are proud to have you as one of our key stakeholders. As part of our sustainability reporting process, we are reaching out to gather your views as to the key sustainability topics we should report on.

This will help us to not only produce a better report but also to become a more sustainable company by focusing our attention to the most important issues!

Please let us know what you think by participating in this short survey.`
  );

  const [isLaunching, setIsLaunching] = useState(false);

  const handleLaunchSurvey = async () => {
    if (!emailSubject || !emailHeadline || !emailContent) {
      alert("Please fill all email fields.");
      return;
    }
    setIsLaunching(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}/launch`, {
        emailSubject,
        emailHeadline,
        emailContent,
      });
      alert("Survey launched successfully!");
      navigate('/app/surveys'); // Redirect to the survey dashboard
    } catch (error) {
      console.error("Failed to launch survey:", error);
      alert("Error: Could not launch survey.");
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Schedule & Launch</h1>
        <p className="text-slate-500 mt-2">Customize your email invitation and launch your materiality assessment.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Premium Stepper */}
        <div className="lg:col-span-3 lg:sticky lg:top-24">
          <div className="relative flex flex-col gap-8">
            {/* Background connecting line */}
            <div className="absolute left-[19px] top-10 bottom-10 w-[2px] bg-slate-200 z-0 hidden lg:block"></div>
            
            {/* Step 1: Completed */}
            <div className="flex items-start gap-4 relative z-10">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 shadow-sm shrink-0 ring-4 ring-white">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="pt-2">
                <h3 className="font-bold text-slate-900 text-lg leading-none">Participants</h3>
                <p className="text-sm text-slate-500 mt-1.5 font-medium">Internal & external added</p>
              </div>
            </div>

            {/* Step 2: Active */}
            <div className="flex items-start gap-4 relative z-10">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 text-white font-bold shadow-lg shadow-blue-600/30 shrink-0 ring-4 ring-white">
                2
              </div>
              <div className="pt-2">
                <h3 className="font-bold text-blue-700 text-lg leading-none">Schedule</h3>
                <p className="text-sm text-slate-500 mt-1.5 font-medium">Set dates & invitations</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Content */}
        <div className="lg:col-span-9">
          
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            
            {/* Left Box: Form */}
            <Card className="border-slate-200 shadow-sm rounded-2xl bg-white overflow-hidden h-fit">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-5">
                <CardTitle className="text-xl text-slate-800 flex items-center gap-2">
                  <PenTool className="h-5 w-5 text-blue-600" /> Email Configuration
                </CardTitle>
                <CardDescription className="mt-1 text-slate-500">
                  Personalize the email your stakeholders will receive.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                
                <div className="space-y-2">
                  <Label htmlFor="subject" className="text-slate-700 font-semibold">Email Subject *</Label>
                  <Input 
                    id="subject" 
                    value={emailSubject} 
                    onChange={(e) => setEmailSubject(e.target.value)} 
                    className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="headline" className="text-slate-700 font-semibold">Email Headline *</Label>
                  <Input 
                    id="headline" 
                    value={emailHeadline} 
                    onChange={(e) => setEmailHeadline(e.target.value)} 
                    className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="content" className="text-slate-700 font-semibold">Email Body Content *</Label>
                  <Textarea 
                    id="content" 
                    rows={8} 
                    value={emailContent} 
                    onChange={(e) => setEmailContent(e.target.value)} 
                    className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl resize-y min-h-[200px]"
                  />
                </div>

              </CardContent>
            </Card>

            {/* Right Box: Live Preview */}
            <Card className="border-slate-200 shadow-sm rounded-2xl bg-slate-50/50 overflow-hidden h-fit sticky top-24">
              <CardHeader className="border-b border-slate-200/60 pb-4 pt-5 px-6 bg-white flex flex-row items-center justify-between">
                <CardTitle className="text-lg text-slate-800 flex items-center gap-2">
                  <Eye className="h-5 w-5 text-slate-400" /> Live Preview
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                
                {/* Email Client Mockup */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  
                  {/* Email Header */}
                  <div className="bg-slate-50 border-b border-slate-200 p-4 space-y-2">
                    <div className="flex gap-3 text-sm">
                      <span className="text-slate-400 font-medium w-12 shrink-0">From:</span>
                      <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-blue-500" /> RecyGlo Sustainability Team
                      </span>
                    </div>
                    <div className="flex gap-3 text-sm">
                      <span className="text-slate-400 font-medium w-12 shrink-0">Subject:</span>
                      <span className="font-semibold text-slate-900">{emailSubject || "(No Subject)"}</span>
                    </div>
                  </div>

                  {/* Email Body */}
                  <div className="p-6 md:p-8">
                    <h2 className="text-2xl font-bold text-slate-900 mb-6 leading-tight">
                      {emailHeadline || "Headline goes here"}
                    </h2>
                    <div className="text-slate-700 text-[15px] leading-relaxed whitespace-pre-wrap">
                      {emailContent || "Your email content will appear here..."}
                    </div>
                    
                    {/* Mock Survey Button */}
                    <div className="mt-8">
                      <div className="inline-flex items-center justify-center h-12 px-6 rounded-lg bg-blue-600 text-white font-semibold cursor-not-allowed opacity-90">
                        Take the Survey
                      </div>
                    </div>
                  </div>

                </div>

              </CardContent>
            </Card>

          </div>

          {/* Bottom Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between mt-8 pt-6 border-t border-slate-200 gap-4">
            <Button 
              variant="ghost" 
              className="w-full sm:w-auto text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl" 
              onClick={() => navigate(`/app/create-survey/${surveyId}`)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Participants
            </Button>
            <Button 
              onClick={handleLaunchSurvey} 
              disabled={isLaunching}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl h-11 px-8 shadow-md shadow-blue-600/20 transition-all group"
            >
              {isLaunching ? 'Launching Survey...' : (
                <>
                  <Rocket className="h-4 w-4 mr-2 group-hover:-translate-y-1 group-hover:translate-x-1 transition-transform" /> 
                  Launch Survey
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