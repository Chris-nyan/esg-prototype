/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslate } from "@/hooks/useTranslate";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { 
  Download, 
  Search, 
  ArrowLeft, 
  FileText, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  MessageSquare, 
  ListOrdered,
  Building2,
  Mail
} from 'lucide-react';
import { cn } from '@/lib/utils';

const SurveyRepositoryPage = () => {
  const t = useTranslate();
  const { surveyId } = useParams();
  const navigate = useNavigate();
  const [survey, setSurvey] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSurveyDetails = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}`);
        setSurvey(response.data);
      } catch (error) {
        console.error("Failed to fetch survey details:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSurveyDetails();
  }, [surveyId]);

  const formatDate = (dateString) => new Date(dateString).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse p-6">
        <div className="h-8 w-48 bg-slate-200 rounded-md mb-8"></div>
        <div className="h-32 w-full bg-slate-200 rounded-2xl mb-8"></div>
        <div className="h-10 w-full max-w-sm bg-slate-200 rounded-xl mb-4"></div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-16 w-full bg-slate-100 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <FileText className="h-16 w-16 text-slate-300 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800">{t('survey_details.not_found.title')}</h2>
        <p className="text-slate-500 mt-2 mb-6">{t('survey_details.not_found.description')}</p>
        <Button onClick={() => navigate(-1)} className="bg-blue-600 hover:bg-blue-700">{t('survey_details.not_found.button')}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      
      {/* Header & Back Button */}
      <div className="flex flex-col gap-2">
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-fit text-slate-500 hover:text-slate-900 hover:bg-slate-100 -ml-2 rounded-lg" 
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> {t('survey_details.back_to_repo')}
        </Button>
        <div className="flex items-center gap-3">
          {/* <FileText className="h-8 w-8 text-blue-600" /> */}
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{t('survey_details.title')}</h1>
        </div>
      </div>

      {/* Survey Meta Card */}
      <Card className="border-slate-200 shadow-sm rounded-2xl bg-white overflow-hidden relative">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div>
        <CardContent className="p-6 sm:p-8 flex flex-col md:flex-row justify-between md:items-center gap-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">{survey.title}</h2>
            <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-sm text-slate-600 font-medium">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm">
                <CheckCircle2 className="h-3.5 w-3.5" /> {t('survey_details.meta.active')}
              </span>
              <span className="flex items-center gap-2 bg-slate-50 px-3 py-1 rounded-md border border-slate-100">
                <Calendar className="h-4 w-4 text-slate-400" /> 
                {t('survey_details.meta.start')}: <span className="text-slate-900">{formatDate(survey.createdAt)}</span>
              </span>
              <span className="flex items-center gap-2 bg-slate-50 px-3 py-1 rounded-md border border-slate-100">
                <Calendar className="h-4 w-4 text-slate-400" /> 
                {t('survey_details.meta.end')}: <span className="text-slate-900">{formatDate(survey.createdAt)}</span>
              </span>
            </div>
          </div>
          <Button variant="outline" className="shrink-0 border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-all font-semibold rounded-xl h-11 px-5 shadow-sm">
            <Download className="h-4 w-4 mr-2 text-blue-600" />
            {t('survey_details.meta.download_btn')}
          </Button>
        </CardContent>
      </Card>

      {/* Stakeholders Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mb-2">
          <div>
            <h3 className="text-xl font-bold text-slate-900">{t('survey_details.stakeholders.title')}</h3>
            <p className="text-sm text-slate-500 mt-1">{t('survey_details.stakeholders.subtitle')}</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder={t('survey_details.stakeholders.search_placeholder')} 
              className="pl-9 bg-white border-slate-200 focus-visible:ring-blue-600 rounded-xl shadow-sm" 
            />
          </div>
        </div>

        <Card className="border-slate-200 shadow-sm rounded-2xl bg-white overflow-hidden">
          {/* Header Row for Desktop */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 bg-slate-50 border-b border-slate-100 text-xs font-bold uppercase tracking-wider text-slate-500">
            <div className="col-span-4">{t('survey_details.stakeholders.columns.participant')}</div>
            <div className="col-span-3">{t('survey_details.stakeholders.columns.category')}</div>
            <div className="col-span-2">{t('survey_details.stakeholders.columns.relation')}</div>
            <div className="col-span-3 text-right pr-6">{t('survey_details.stakeholders.columns.status')}</div>
          </div>

          <Accordion type="single" collapsible className="w-full">
            {survey.recipients.map((stakeholder) => {
              const initials = (stakeholder.name || stakeholder.email || 'NA').substring(0, 2).toUpperCase();
              
              return (
                <AccordionItem value={`item-${stakeholder.id}`} key={stakeholder.id} className="border-b border-slate-100 last:border-0">
                  <AccordionTrigger className="hover:no-underline py-4 px-4 sm:px-6 hover:bg-slate-50/80 transition-colors data-[state=open]:bg-blue-50/30">
                    
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center w-full text-sm text-left">
                      
                      <div className="flex items-center gap-3 col-span-4 overflow-hidden">
                        <div className="w-10 h-10 shrink-0 bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200 text-blue-700 rounded-full flex items-center justify-center font-bold text-sm shadow-sm">
                          {initials}
                        </div>
                        <div className="flex flex-col items-start text-left truncate">
                          <span className="font-bold text-slate-900 truncate w-full">{stakeholder.name || 'Unknown Name'}</span>
                          <span className="text-xs text-slate-500 truncate w-full flex items-center gap-1 mt-0.5">
                            <Mail className="h-3 w-3" /> {stakeholder.email}
                          </span>
                        </div>
                      </div>

                      <div className="hidden md:flex items-center text-slate-600 col-span-3">
                        <Building2 className="h-4 w-4 mr-2 text-slate-400 shrink-0" />
                        <span className="truncate">{stakeholder.category || t('survey_details.stakeholders.uncategorized')}</span>
                      </div>

                      <div className="hidden md:flex items-center col-span-2">
                         <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-md text-[11px] font-bold uppercase tracking-wider">
                           {stakeholder.external || 'N/A'}
                         </span>
                      </div>

                      <div className="flex items-center justify-start md:justify-end col-span-3 pr-2">
                        <span className={cn(
                          "px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border flex items-center gap-1.5", 
                          stakeholder.isSubmitted 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        )}>
                          {stakeholder.isSubmitted ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                          {stakeholder.isSubmitted ? t('survey_details.stakeholders.status_responded') : t('survey_details.stakeholders.status_awaiting')}
                        </span>
                      </div>

                    </div>
                  </AccordionTrigger>
                  
                  <AccordionContent className="p-0 border-t border-slate-100">
                    <div className="bg-slate-50/50 p-6">
                      {stakeholder.isSubmitted ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-left">
                          
                          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                            <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2 pb-3 border-b border-slate-100">
                              <ListOrdered className="h-5 w-5 text-blue-600" /> {t('survey_details.stakeholders.prioritization')}
                            </h4>
                            <div className="space-y-2">
                              {stakeholder.responses.map((response, index) => (
                                <div key={response.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors">
                                  <span className="flex items-center justify-center h-6 w-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold shrink-0 mt-0.5">
                                    {index + 1}
                                  </span>
                                  <span className="text-sm font-medium text-slate-700 pt-0.5 leading-snug">
                                    {response.topic.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-col h-full">
                            {stakeholder.comment ? (
                              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm h-full">
                                <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2 pb-3 border-b border-slate-100">
                                  <MessageSquare className="h-5 w-5 text-blue-600" /> {t('survey_details.stakeholders.comments')}
                                </h4>
                                <div className="relative">
                                  <div className="absolute top-0 left-0 w-1 h-full bg-blue-200 rounded-full"></div>
                                  <p className="text-sm text-slate-600 italic leading-relaxed pl-4 py-1">
                                    "{stakeholder.comment}"
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center h-full bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-6 text-center">
                                <MessageSquare className="h-8 w-8 text-slate-300 mb-2" />
                                <p className="text-sm font-medium text-slate-500">{t('survey_details.stakeholders.no_comments')}</p>
                              </div>
                            )}
                          </div>

                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-10 text-center">
                          <div className="h-12 w-12 bg-amber-50 rounded-full flex items-center justify-center mb-3">
                            <Clock className="h-6 w-6 text-amber-500" />
                          </div>
                          <p className="text-sm font-semibold text-slate-700">{t('survey_details.stakeholders.status_awaiting')}</p>
                          <p className="text-xs text-slate-500 mt-1 max-w-sm">{t('survey_details.stakeholders.waiting_desc')}</p>
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
            
            {survey.recipients.length === 0 && (
              <div className="text-center py-12 text-slate-500 font-medium bg-slate-50">
                {t('survey_details.stakeholders.empty_list')}
              </div>
            )}
          </Accordion>
        </Card>
      </div>

    </div>
  );
};

export default SurveyRepositoryPage;