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
    <div className="space-y-8 pb-10">
      
      {/* Header Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
          {t('extraction.title')}
        </h1>
        <p className="text-slate-500 mt-2 max-w-3xl leading-relaxed">
          {t('extraction.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* Left Column: Input Form */}
        <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-6">
            <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
              <span className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 text-blue-700 text-sm font-bold">1</span>
              {t('extraction.input_card.title')}
            </CardTitle>
            <CardDescription className="text-slate-500">
              {t('extraction.input_card.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            
            <div className="space-y-2.5">
              <Label htmlFor="prompt" className="text-sm font-semibold text-slate-700">{t('extraction.input_card.prompt_label')}</Label>
              <Input 
                id="prompt" 
                value={prompt} 
                onChange={(e) => setPrompt(e.target.value)} 
                placeholder={t('extraction.input_card.prompt_placeholder')} 
                className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 h-11 rounded-xl"
              />
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="fileUpload" className="text-sm font-semibold text-slate-700">{t('extraction.input_card.upload_label')}</Label>
              <label 
                htmlFor="fileUpload" 
                className={cn(
                  "flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200",
                  file ? "border-blue-400 bg-blue-50/50" : "border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-blue-300"
                )}
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <div className={cn("p-3 rounded-full mb-3", file ? "bg-blue-100 text-blue-600" : "bg-white border border-slate-200 text-slate-400 shadow-sm")}>
                    {file ? <FileText className="w-6 h-6" /> : <Upload className="w-6 h-6" />}
                  </div>
                  <p className="text-sm text-slate-600 text-center">
                    {file ? (
                      <span className="font-semibold text-blue-700">{file.name}</span>
                    ) : (
                      <>
                        <span className="font-semibold text-blue-600">{t('extraction.input_card.upload_action')}</span>{" "}
                        {t('extraction.input_card.upload_drag')}
                      </>
                    )}
                  </p>
                </div>
                <Input id="fileUpload" type="file" className="hidden" onChange={handleFileChange} accept=".pdf" />
              </label>
            </div>

            <div className="relative py-2">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center text-xs font-bold uppercase tracking-widest text-slate-400">
                  <span className="bg-white px-3">{t('extraction.input_card.or_paste')}</span>
                </div>
            </div>

            <div className="space-y-2.5">
              <Textarea 
                id="textContent" 
                rows={5} 
                value={textContent} 
                onChange={handleTextChange} 
                placeholder={t('extraction.input_card.paste_placeholder')} 
                className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl resize-none"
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
              <div className="p-3 mt-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600 text-center font-medium">
                {error}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Output Data */}
        <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden flex flex-col h-full min-h-[500px]">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
                <span className="flex items-center justify-center h-6 w-6 rounded-full bg-blue-100 text-blue-700 text-sm font-bold">2</span>
                {t('extraction.output_card.title')}
              </CardTitle>
              <CardDescription className="text-slate-500 mt-1">
                {t('extraction.output_card.description')}
              </CardDescription>
            </div>
            <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleDownloadExcel} 
                  disabled={!extractedData || tableRows.length === 0}
                  className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors font-medium rounded-lg"
                >
                  <Download className="h-4 w-4 mr-2" /> {t('extraction.buttons.export')}
                </Button>
                <Button 
                  size="sm"
                  className="bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg shadow-sm" 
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
                    <TableHeader className="bg-slate-50">
                      <TableRow className="border-slate-200 hover:bg-slate-50">
                        {tableHeaders.map((header, index) => (
                          <TableHead key={index} className="font-semibold text-slate-700 whitespace-nowrap">
                            {header}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tableRows.map((row, rowIndex) => (
                        <TableRow key={rowIndex} className="border-slate-100 hover:bg-slate-50/50 transition-colors">
                          {row.map((cell, cellIndex) => (
                            <TableCell key={cellIndex} className="text-slate-600">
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
                  <div className="h-16 w-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mb-4">
                    <Database className="h-8 w-8 opacity-50" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-800">{t('extraction.empty_state.no_data_title')}</h3>
                  <p className="text-slate-500 mt-2 max-w-sm">{t('extraction.empty_state.no_data_desc')}</p>
                </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center flex-1 p-12 text-center bg-slate-50/30">
                <div className="h-20 w-20 bg-slate-100 text-slate-300 rounded-full flex items-center justify-center mb-5 shadow-inner">
                  <Wand2 className="h-10 w-10" />
                </div>
                <h3 className="text-lg font-semibold text-slate-800">{t('extraction.empty_state.awaiting_title')}</h3>
                <p className="text-slate-500 mt-2 max-w-sm">{t('extraction.empty_state.awaiting_desc')}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* --- Loading Dialog --- */}
      <Dialog open={isLoading}>
        <DialogContent className="sm:max-w-md bg-white p-0 rounded-2xl border-slate-200 shadow-2xl overflow-hidden" hideCloseButton>
          <div className="p-8 text-center bg-gradient-to-b from-blue-50 to-white">
            <div className="flex items-center justify-center mb-6">
              <div className="relative">
                <div className="absolute inset-0 rounded-full blur-xl bg-blue-200 animate-pulse"></div>
                <div className="relative bg-white p-4 rounded-full shadow-md border border-blue-100 text-blue-600">
                  <Loader2 className="h-10 w-10 animate-spin" />
                </div>
              </div>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">{t('extraction.dialogs.loading_title')}</h3>
            <p className="text-slate-500 text-sm mb-6">{t('extraction.dialogs.loading_desc')}</p>
            
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm relative">
              <Sparkles className="h-4 w-4 text-amber-400 absolute top-3 left-3" />
              <p className="text-sm text-slate-600 italic px-6 font-medium">"{quote}"</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* --- Success Dialog --- */}
      <Dialog open={isSuccessOpen} onOpenChange={setIsSuccessOpen}>
        <DialogContent className="sm:max-w-md bg-white rounded-2xl border-slate-200 shadow-2xl">
          <div className="flex flex-col items-center text-center py-6 px-4">
            <div className="h-20 w-20 bg-emerald-50 rounded-full flex items-center justify-center mb-5 relative">
               <div className="absolute inset-0 rounded-full bg-emerald-100 animate-ping opacity-20"></div>
               <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            </div>
            <DialogTitle className="text-2xl font-bold text-slate-900">{t('extraction.dialogs.success_title')}</DialogTitle>
            <DialogDescription className="mt-3 text-slate-500 text-base">
              {t('extraction.dialogs.success_desc')}
            </DialogDescription>
            <div className="w-full mt-8 space-y-3">
              <Button className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-md" onClick={handleGoToDataHub}>
                {t('extraction.buttons.view_hub')}
              </Button>
              <Button variant="ghost" className="w-full h-12 text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-xl" onClick={() => setIsSuccessOpen(false)}>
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