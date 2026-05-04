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
      <div className="space-y-6 animate-pulse p-6 transition-colors">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-700 rounded-md mb-8"></div>
        <div className="h-32 w-full bg-slate-200 dark:bg-slate-800 rounded-2xl mb-8"></div>
        <div className="h-10 w-full max-w-sm bg-slate-200 dark:bg-slate-700 rounded-xl mb-4"></div>
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-16 w-full bg-slate-100 dark:bg-slate-800/50 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center transition-colors">
        <FileText className="h-16 w-16 text-slate-300 dark:text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{t('survey_details.not_found.title')}</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2 mb-6">{t('survey_details.not_found.description')}</p>
        <Button onClick={() => navigate(-1)} className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500">{t('survey_details.not_found.button')}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10 transition-colors duration-300">
      
      {/* Header & Back Button */}
      <div className="flex flex-col gap-2">
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-fit text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 -ml-2 rounded-lg transition-colors" 
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> {t('survey_details.back_to_repo')}
        </Button>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight transition-colors">{t('survey_details.title')}</h1>
        </div>
      </div>

      {/* Survey Meta Card */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 overflow-hidden relative transition-colors">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600 dark:bg-blue-500"></div>
        <CardContent className="p-6 sm:p-8 flex flex-col md:flex-row justify-between md:items-center gap-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-3 transition-colors">{survey.title}</h2>
            <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-sm text-slate-600 dark:text-slate-400 font-medium">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50 shadow-sm transition-colors">
                <CheckCircle2 className="h-3.5 w-3.5" /> {t('survey_details.meta.active')}
              </span>
              <span className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-3 py-1 rounded-md border border-slate-100 dark:border-slate-700 transition-colors">
                <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" /> 
                {t('survey_details.meta.start')}: <span className="text-slate-900 dark:text-slate-200">{formatDate(survey.createdAt)}</span>
              </span>
              <span className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-3 py-1 rounded-md border border-slate-100 dark:border-slate-700 transition-colors">
                <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" /> 
                {t('survey_details.meta.end')}: <span className="text-slate-900 dark:text-slate-200">{formatDate(survey.createdAt)}</span>
              </span>
            </div>
          </div>
          <Button variant="outline" className="shrink-0 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800/50 transition-all font-semibold rounded-xl h-11 px-5 shadow-sm">
            <Download className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
            {t('survey_details.meta.download_btn')}
          </Button>
        </CardContent>
      </Card>

      {/* Stakeholders Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 mb-2">
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 transition-colors">{t('survey_details.stakeholders.title')}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 transition-colors">{t('survey_details.stakeholders.subtitle')}</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <Input 
              placeholder={t('survey_details.stakeholders.search_placeholder')} 
              className="pl-9 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl shadow-sm transition-colors" 
            />
          </div>
        </div>

        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl bg-white dark:bg-slate-900 overflow-hidden transition-colors">
          {/* Header Row for Desktop */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 transition-colors">
            <div className="col-span-4">{t('survey_details.stakeholders.columns.participant')}</div>
            <div className="col-span-3">{t('survey_details.stakeholders.columns.category')}</div>
            <div className="col-span-2">{t('survey_details.stakeholders.columns.relation')}</div>
            <div className="col-span-3 text-right pr-6">{t('survey_details.stakeholders.columns.status')}</div>
          </div>

          <Accordion type="single" collapsible className="w-full">
            {survey.recipients.map((stakeholder) => {
              const initials = (stakeholder.name || stakeholder.email || 'NA').substring(0, 2).toUpperCase();
              
              return (
                <AccordionItem value={`item-${stakeholder.id}`} key={stakeholder.id} className="border-b border-slate-100 dark:border-slate-800 last:border-0 transition-colors">
                  <AccordionTrigger className="hover:no-underline py-4 px-4 sm:px-6 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors data-[state=open]:bg-blue-50/30 dark:data-[state=open]:bg-blue-900/10">
                    
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center w-full text-sm text-left">
                      
                      <div className="flex items-center gap-3 col-span-4 overflow-hidden">
                        <div className="w-10 h-10 shrink-0 bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 border border-blue-200 dark:border-blue-800/50 text-blue-700 dark:text-blue-400 rounded-full flex items-center justify-center font-bold text-sm shadow-sm transition-colors">
                          {initials}
                        </div>
                        <div className="flex flex-col items-start text-left truncate">
                          <span className="font-bold text-slate-900 dark:text-slate-100 truncate w-full transition-colors">{stakeholder.name || 'Unknown Name'}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 truncate w-full flex items-center gap-1 mt-0.5 transition-colors">
                            <Mail className="h-3 w-3" /> {stakeholder.email}
                          </span>
                        </div>
                      </div>

                      <div className="hidden md:flex items-center text-slate-600 dark:text-slate-400 col-span-3 transition-colors">
                        <Building2 className="h-4 w-4 mr-2 text-slate-400 dark:text-slate-500 shrink-0" />
                        <span className="truncate">{stakeholder.category || t('survey_details.stakeholders.uncategorized')}</span>
                      </div>

                      <div className="hidden md:flex items-center col-span-2">
                         <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-md text-[11px] font-bold uppercase tracking-wider transition-colors">
                           {stakeholder.external || 'N/A'}
                         </span>
                      </div>

                      <div className="flex items-center justify-start md:justify-end col-span-3 pr-2">
                        <span className={cn(
                          "px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border flex items-center gap-1.5 transition-colors", 
                          stakeholder.isSubmitted 
                            ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50" 
                            : "bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50"
                        )}>
                          {stakeholder.isSubmitted ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                          {stakeholder.isSubmitted ? t('survey_details.stakeholders.status_responded') : t('survey_details.stakeholders.status_awaiting')}
                        </span>
                      </div>

                    </div>
                  </AccordionTrigger>
                  
                  <AccordionContent className="p-0 border-t border-slate-100 dark:border-slate-800 transition-colors">
                    <div className="bg-slate-50/50 dark:bg-slate-900/50 p-6 transition-colors">
                      {stakeholder.isSubmitted ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-left">
                          
                          <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm transition-colors">
                            <h4 className="font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-700 transition-colors">
                              <ListOrdered className="h-5 w-5 text-blue-600 dark:text-blue-400" /> {t('survey_details.stakeholders.prioritization')}
                            </h4>
                            <div className="space-y-2">
                              {stakeholder.responses.map((response, index) => (
                                <div key={response.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                                  <span className="flex items-center justify-center h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 text-xs font-bold shrink-0 mt-0.5 transition-colors">
                                    {index + 1}
                                  </span>
                                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300 pt-0.5 leading-snug transition-colors">
                                    {response.topic.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-col h-full">
                            {stakeholder.comment ? (
                              <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm h-full transition-colors">
                                <h4 className="font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-700 transition-colors">
                                  <MessageSquare className="h-5 w-5 text-blue-600 dark:text-blue-400" /> {t('survey_details.stakeholders.comments')}
                                </h4>
                                <div className="relative">
                                  <div className="absolute top-0 left-0 w-1 h-full bg-blue-200 dark:bg-blue-800 rounded-full transition-colors"></div>
                                  <p className="text-sm text-slate-600 dark:text-slate-300 italic leading-relaxed pl-4 py-1 transition-colors">
                                    "{stakeholder.comment}"
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center h-full bg-slate-50 dark:bg-slate-800/50 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center transition-colors">
                                <MessageSquare className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-2 transition-colors" />
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 transition-colors">{t('survey_details.stakeholders.no_comments')}</p>
                              </div>
                            )}
                          </div>

                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-10 text-center">
                          <div className="h-12 w-12 bg-amber-50 dark:bg-amber-900/20 rounded-full flex items-center justify-center mb-3 transition-colors">
                            <Clock className="h-6 w-6 text-amber-500 dark:text-amber-400" />
                          </div>
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 transition-colors">{t('survey_details.stakeholders.status_awaiting')}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm transition-colors">{t('survey_details.stakeholders.waiting_desc')}</p>
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
            
            {survey.recipients.length === 0 && (
              <div className="text-center py-12 text-slate-500 dark:text-slate-400 font-medium bg-slate-50 dark:bg-slate-900 transition-colors">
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