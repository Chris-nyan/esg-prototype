/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { useTranslate } from "@/hooks/useTranslate"; // Using your custom hook
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Upload, Download, Loader2, Sparkles, Wand2, Save, CheckCircle2, Database, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

const DataExtractionPage = () => {
  const t  = useTranslate(); // Initialize hook
  const navigate = useNavigate();
  
  // Use translation for the default prompt
  const [prompt, setPrompt] = useState('Extract the total Scope 1 and Scope 2 emissions in tonnes.');
  const [textContent, setTextContent] = useState('');
  const [file, setFile] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [quote, setQuote] = useState('');
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);

  const [tableHeaders, setTableHeaders] = useState([]);
  const [tableRows, setTableRows] = useState([]);

  useEffect(() => {
    if (isLoading) {
      // Accessing the array of quotes from JSON
      const quotes = t('extraction.quotes'); 
      if (Array.isArray(quotes)) {
        const randomIndex = Math.floor(Math.random() * quotes.length);
        setQuote(quotes[randomIndex]);
      }
    }
  }, [isLoading, t]);

  const handleFileChange = (event) => {
    setFile(event.target.files[0]);
    setTextContent('');
  };
  
  const handleTextChange = (event) => {
    setTextContent(event.target.value);
    setFile(null);
  };

  const processExtractedData = (data) => {
    setExtractedData(data);
    if (data && typeof data === 'object' && Object.keys(data).length > 0) {
      if (Array.isArray(data) && data.length > 0) {
        setTableHeaders(Object.keys(data[0]));
        setTableRows(data.map(item => Object.values(item)));
      } else {
        setTableHeaders(Object.keys(data));
        setTableRows([Object.values(data)]);
      }
    } else {
      setTableHeaders([]);
      setTableRows([]);
    }
  };

  const handleDownloadExcel = () => {
    if (tableRows.length === 0) return;
    const dataToExport = [tableHeaders, ...tableRows];
    const worksheet = XLSX.utils.aoa_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Extracted Data");
    XLSX.writeFile(workbook, "extracted_data.xlsx");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!prompt || (!file && !textContent)) {
        setError(t('extraction.alerts.missing_fields'));
        return;
    }
    setIsLoading(true);
    setError('');
    processExtractedData(null);

    const formData = new FormData();
    formData.append('prompt', prompt);
    if (file) {
      formData.append('document', file);
    } else {
      formData.append('textContent', textContent);
    }

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/extract`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      processExtractedData(response.data);
    } catch (err) {
      setError(t('extraction.alerts.extract_failed'));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToDataHub = async () => {
    if (!extractedData) return;
    setIsSaving(true);
    try {
      const dataToSave = Array.isArray(extractedData) ? extractedData : [extractedData];
      for (const item of dataToSave) {
        for (const key in item) {
          if (Object.hasOwnProperty.call(item, key)) {
            const value = item[key];
            await axios.post(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics`, {
              metricKey: key, value, source: file ? file.name : "Pasted Text", year: new Date().getFullYear()
            });
          }
        }
      }
      setIsSuccessOpen(true);
    } catch (error) {
      alert(t('extraction.alerts.save_failed'));
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleGoToDataHub = () => {
    setIsSuccessOpen(false);
    navigate('/app/data-hub');
  };

  return (
    <div className="space-y-8 pb-10 transition-colors duration-300">
      
      {/* Header Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-3">
          {t('extraction.title')}
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-3xl leading-relaxed">
          {t('extraction.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* Left Column: Input Form */}
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden bg-white dark:bg-slate-900 transition-colors">
          <CardHeader className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 pb-6 transition-colors">
            <CardTitle className="text-xl flex items-center gap-2 text-slate-800 dark:text-slate-100">
              <span className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 text-sm font-bold transition-colors">1</span>
              {t('extraction.input_card.title')}
            </CardTitle>
            <CardDescription className="text-slate-500 dark:text-slate-400">
              {t('extraction.input_card.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            
            <div className="space-y-2.5">
              <Label htmlFor="prompt" className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t('extraction.input_card.prompt_label')}</Label>
              <Input 
                id="prompt" 
                value={prompt} 
                onChange={(e) => setPrompt(e.target.value)} 
                placeholder={t('extraction.input_card.prompt_placeholder')} 
                className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 h-11 rounded-xl transition-colors"
              />
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="fileUpload" className="text-sm font-semibold text-slate-700 dark:text-slate-300">{t('extraction.input_card.upload_label')}</Label>
              <label 
                htmlFor="fileUpload" 
                className={cn(
                  "flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200",
                  file 
                    ? "border-blue-400 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-900/20" 
                    : "border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 hover:bg-blue-50 dark:hover:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-500"
                )}
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <div className={cn(
                    "p-3 rounded-full mb-3 transition-colors", 
                    file 
                      ? "bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400" 
                      : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-300 shadow-sm"
                  )}>
                    {file ? <FileText className="w-6 h-6" /> : <Upload className="w-6 h-6" />}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 text-center">
                    {file ? (
                      <span className="font-semibold text-blue-700 dark:text-blue-400">{file.name}</span>
                    ) : (
                      <>
                        <span className="font-semibold text-blue-600 dark:text-blue-400">{t('extraction.input_card.upload_action')}</span>{" "}
                        {t('extraction.input_card.upload_drag')}
                      </>
                    )}
                  </p>
                </div>
                <Input id="fileUpload" type="file" className="hidden" onChange={handleFileChange} accept=".pdf" />
              </label>
            </div>

            <div className="relative py-2">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-200 dark:border-slate-800 transition-colors" /></div>
                <div className="relative flex justify-center text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                  <span className="bg-white dark:bg-slate-900 px-3 transition-colors">{t('extraction.input_card.or_paste')}</span>
                </div>
            </div>

            <div className="space-y-2.5">
              <Textarea 
                id="textContent" 
                rows={5} 
                value={textContent} 
                onChange={handleTextChange} 
                placeholder={t('extraction.input_card.paste_placeholder')} 
                className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl resize-none transition-colors"
              />
            </div>

            <Button 
              type="button" 
              onClick={handleSubmit} 
              disabled={isLoading || (!prompt || (!file && !textContent))} 
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 transition-all group"
            >
              {isLoading ? (
                <>{t('extraction.buttons.processing')}</>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" /> 
                  {t('extraction.buttons.extract')}
                </>
              )}
            </Button>
            
            {error && (
              <div className="p-3 mt-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-sm text-red-600 dark:text-red-400 text-center font-medium transition-colors">
                {error}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Output Data */}
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden flex flex-col h-full min-h-[500px] bg-white dark:bg-slate-900 transition-colors">
          <CardHeader className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors">
            <div>
              <CardTitle className="text-xl flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <span className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 text-sm font-bold transition-colors">2</span>
                {t('extraction.output_card.title')}
              </CardTitle>
              <CardDescription className="text-slate-500 dark:text-slate-400 mt-1">
                {t('extraction.output_card.description')}
              </CardDescription>
            </div>
            <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleDownloadExcel} 
                  disabled={!extractedData || tableRows.length === 0}
                  className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors font-medium rounded-lg"
                >
                  <Download className="h-4 w-4 mr-2" /> {t('extraction.buttons.export')}
                </Button>
                <Button 
                  size="sm"
                  className="bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm transition-colors" 
                  onClick={handleSaveToDataHub} 
                  disabled={!extractedData || isSaving}
                >
                  {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  {t('extraction.buttons.save')}
                </Button>
            </div>
          </CardHeader>
          
          <CardContent className="p-0 flex-1 flex flex-col overflow-hidden">
            {extractedData ? (
              tableRows.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50 dark:bg-slate-800/50 transition-colors">
                      <TableRow className="border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        {tableHeaders.map((header, index) => (
                          <TableHead key={index} className="font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {header}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tableRows.map((row, rowIndex) => (
                        <TableRow key={rowIndex} className="border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                          {row.map((cell, cellIndex) => (
                            <TableCell key={cellIndex} className="text-slate-600 dark:text-slate-300">
                              {String(cell)}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center flex-1 p-12 text-center">
                  <div className="h-16 w-16 bg-amber-50 dark:bg-amber-900/20 text-amber-500 dark:text-amber-400 rounded-full flex items-center justify-center mb-4 transition-colors">
                    <Database className="h-8 w-8 opacity-50" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">{t('extraction.empty_state.no_data_title')}</h3>
                  <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm">{t('extraction.empty_state.no_data_desc')}</p>
                </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center flex-1 p-12 text-center bg-slate-50/30 dark:bg-slate-900/30 transition-colors">
                <div className="h-20 w-20 bg-slate-100 dark:bg-slate-800 text-slate-300 dark:text-slate-600 rounded-full flex items-center justify-center mb-5 shadow-inner transition-colors">
                  <Wand2 className="h-10 w-10" />
                </div>
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">{t('extraction.empty_state.awaiting_title')}</h3>
                <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-sm">{t('extraction.empty_state.awaiting_desc')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* --- Loading Dialog --- */}
      <Dialog open={isLoading}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 p-0 rounded-2xl border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden transition-colors" hideCloseButton>
          <div className="p-8 text-center bg-gradient-to-b from-blue-50 to-white dark:from-slate-900 dark:to-slate-900 transition-colors">
            <div className="flex items-center justify-center mb-6">
              <div className="relative">
                <div className="absolute inset-0 rounded-full blur-xl bg-blue-200 dark:bg-blue-900/50 animate-pulse transition-colors"></div>
                <div className="relative bg-white dark:bg-slate-800 p-4 rounded-full shadow-md border border-blue-100 dark:border-blue-900 text-blue-600 dark:text-blue-400 transition-colors">
                  <Loader2 className="h-10 w-10 animate-spin" />
                </div>
              </div>
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">{t('extraction.dialogs.loading_title')}</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">{t('extraction.dialogs.loading_desc')}</p>
            
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm relative transition-colors">
              <Sparkles className="h-4 w-4 text-amber-400 absolute top-3 left-3" />
              <p className="text-sm text-slate-600 dark:text-slate-300 italic px-6 font-medium">"{quote}"</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* --- Success Dialog --- */}
      <Dialog open={isSuccessOpen} onOpenChange={setIsSuccessOpen}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 rounded-2xl border-slate-200 dark:border-slate-800 shadow-2xl transition-colors">
          <div className="flex flex-col items-center text-center py-6 px-4">
            <div className="h-20 w-20 bg-emerald-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center mb-5 relative transition-colors">
               <div className="absolute inset-0 rounded-full bg-emerald-100 dark:bg-emerald-900/40 animate-ping opacity-20"></div>
               <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            </div>
            <DialogTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t('extraction.dialogs.success_title')}</DialogTitle>
            <DialogDescription className="mt-3 text-slate-500 dark:text-slate-400 text-base">
              {t('extraction.dialogs.success_desc')}
            </DialogDescription>
            <div className="w-full mt-8 space-y-3">
              <Button className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-md" onClick={handleGoToDataHub}>
                {t('extraction.buttons.view_hub')}
              </Button>
              <Button variant="ghost" className="w-full h-12 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors" onClick={() => setIsSuccessOpen(false)}>
                {t('extraction.buttons.extract_more')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DataExtractionPage;