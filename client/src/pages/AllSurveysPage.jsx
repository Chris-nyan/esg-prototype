/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslate } from "@/hooks/useTranslate";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  PlusCircle, 
  CheckCircle2, 
  FileText, 
  Calendar, 
  Users, 
  Clock, 
  ArrowLeft, 
  Trash2, 
  Edit3,
  Inbox
} from 'lucide-react';
import { cn } from '@/lib/utils';

const AllSurveysPage = () => {
  const t = useTranslate();
  const navigate = useNavigate();
  const [surveys, setSurveys] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSurveys = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/surveys`);
        setSurveys(response.data);
      } catch (error) {
        console.error("Failed to fetch surveys:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSurveys();
  }, []);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleDelete = (id) => {
    if(window.confirm(t('surveys.alerts.delete_confirm'))) {
      console.log("Deleting survey:", id);
      // axios.delete(...) logic here
    }
  }

  return (
    <div className="space-y-8 pb-10">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            {t('surveys.title')}
          </h1>
          <p className="text-slate-500 mt-2">{t('surveys.subtitle')}</p>
        </div>
        <Button 
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 font-semibold rounded-xl h-11 px-6"
          onClick={() => navigate('/app/materiality-assessment')}
        >
          <PlusCircle className="h-5 w-5 mr-2" />
          {t('surveys.create_button')}
        </Button>
      </div>

      {/* Filters & Search Row */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-2">{t('surveys.filter_label')}</span>
          <Button variant="outline" size="sm" className="bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 rounded-lg">
            {t('surveys.filters.year')}
          </Button>
          <Button variant="outline" size="sm" className="bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 rounded-lg">
            <CheckCircle2 className="h-4 w-4 mr-1.5" />
            {t('surveys.filters.completed')}
          </Button>
          <Button variant="outline" size="sm" className="bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100 rounded-lg">
            <FileText className="h-4 w-4 mr-1.5" />
            {t('surveys.filters.drafts')}
          </Button>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder={t('surveys.search_placeholder')} 
            className="pl-9 bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-10" 
          />
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="border-slate-200 rounded-2xl shadow-sm animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 w-3/4 bg-slate-200 rounded-md mb-3"></div>
                <div className="h-4 w-1/2 bg-slate-100 rounded-md mb-6"></div>
                <div className="h-16 w-full bg-slate-50 rounded-xl mb-4"></div>
                <div className="h-10 w-full bg-slate-200 rounded-xl"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : surveys.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white border border-slate-200 rounded-2xl border-dashed">
          <div className="h-20 w-20 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mb-4">
            <Inbox className="h-10 w-10" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">{t('surveys.empty.title')}</h2>
          <p className="text-slate-500 mt-2 text-center max-w-sm">{t('surveys.empty.description')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {surveys.map((survey) => (
            <Card key={survey.id} className="border-slate-200 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all group flex flex-col h-full bg-white">
              <CardContent className="p-6 flex flex-col flex-1">
                
                <div className="flex justify-between items-start mb-2 gap-2">
                  <h3 className="font-bold text-slate-900 text-lg leading-tight line-clamp-2">
                    {survey.title}
                  </h3>
                  <span className={cn(
                    "shrink-0 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1", 
                    survey.status === 'draft' 
                      ? "bg-amber-50 text-amber-700 border-amber-200" 
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  )}>
                    {survey.status === 'draft' ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                    {survey.status}
                  </span>
                </div>
                
                <div className="flex items-center text-xs font-medium text-slate-400 mb-5">
                  <Calendar className="w-3.5 h-3.5 mr-1.5" />
                  {t('surveys.card.created')} {formatDate(survey.createdAt)}
                </div>
                
                {survey.status !== 'draft' ? (
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex gap-6 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-lg font-bold text-slate-800 leading-none">
                          {survey.recipients.filter(r => r.isSubmitted).length}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mt-1">{t('surveys.card.responded')}</p>
                      </div>
                    </div>
                    <div className="w-px bg-slate-200"></div>
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                        <Users className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-lg font-bold text-slate-800 leading-none">
                          {survey.recipients.length}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mt-1">{t('surveys.card.participants')}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-amber-50/50 border border-amber-100 border-dashed rounded-xl p-4 flex items-center justify-center mb-6 min-h-[74px]">
                    <p className="text-sm font-medium text-amber-700 flex items-center">
                      <Clock className="w-4 h-4 mr-2" />
                      {t('surveys.card.draft_status')}
                    </p>
                  </div>
                )}

                <div className="mt-auto flex gap-3 pt-2">
                  {survey.status === 'draft' ? (
                    <>
                      <Button 
                        variant="outline"
                        className="flex-1 bg-white border-blue-200 text-blue-700 hover:bg-blue-50 rounded-xl font-semibold transition-colors" 
                        onClick={() => navigate(`/app/create-survey/${survey.id}`)}
                      >
                        <Edit3 className="w-4 h-4 mr-2" /> {t('surveys.card.edit_draft')}
                      </Button>
                      <Button 
                        variant="outline" 
                        size="icon"
                        className="w-11 border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 hover:border-red-200 rounded-xl transition-colors shrink-0"
                        onClick={() => handleDelete(survey.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </>
                  ) : (
                    <Button 
                      className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold" 
                      onClick={() => navigate(`/app/surveys/${survey.id}`)}
                    >
                      {t('surveys.card.view_details')}
                    </Button>
                  )}
                </div>

              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      {/* Footer Back Button */}
      <div className="pt-6 border-t border-slate-200">
        <Button 
          variant="ghost" 
          className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl px-4" 
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> {t('surveys.footer.return')}
        </Button>
      </div>
    </div>
  );
};

export default AllSurveysPage;