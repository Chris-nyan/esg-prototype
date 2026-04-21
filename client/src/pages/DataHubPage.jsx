/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslate } from "@/hooks/useTranslate"; 
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  FilePlus, Trash2, Pencil, Database, Search, Hash, 
  Calendar, Link as LinkIcon, Activity, Download
} from 'lucide-react';
import { cn } from '@/lib/utils';

const MetricFormDialog = ({ open, onOpenChange, metric, onSave }) => {
    // FIXED: Match your working page style
    const t = useTranslate(); 
    const [formData, setFormData] = useState({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (metric) {
            setFormData(metric);
        } else {
            setFormData({ metricKey: '', value: '', unit: '', year: new Date().getFullYear(), source: '' });
        }
    }, [metric, open]);

    const handleChange = (e) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSaveChanges = async () => {
        setIsSaving(true);
        try {
            await onSave(formData);
            onOpenChange(false);
        } catch (error) {
            alert(t('data_hub.alerts.save_fail'));
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[480px] bg-white rounded-2xl border-slate-200 shadow-2xl p-0 overflow-hidden">
                <div className="bg-slate-50/50 border-b border-slate-100 p-6 pb-5">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
                            {metric ? <Pencil className="h-5 w-5 text-blue-600" /> : <FilePlus className="h-5 w-5 text-blue-600" />}
                            {metric ? t('data_hub.dialog.edit_title') : t('data_hub.dialog.add_title')}
                        </DialogTitle>
                        <DialogDescription className="text-slate-500 mt-1">
                            {metric ? t('data_hub.dialog.edit_desc') : t('data_hub.dialog.add_desc')}
                        </DialogDescription>
                    </DialogHeader>
                </div>
                
                <div className="p-6 space-y-5">
                    <div className="space-y-2">
                        <Label htmlFor="metricKey" className="text-slate-700 font-semibold flex items-center gap-1.5">
                            <Activity className="h-4 w-4 text-slate-400" /> {t('data_hub.dialog.labels.name')}
                        </Label>
                        <Input 
                            id="metricKey" 
                            placeholder={t('data_hub.dialog.placeholders.name')} 
                            value={formData.metricKey || ''} 
                            onChange={handleChange} 
                            className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11" 
                        />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2">
                            <Label htmlFor="value" className="text-slate-700 font-semibold flex items-center gap-1.5">
                                <Hash className="h-4 w-4 text-slate-400" /> {t('data_hub.dialog.labels.value')}
                            </Label>
                            <Input 
                                id="value" 
                                placeholder={t('data_hub.dialog.placeholders.value')} 
                                value={formData.value || ''} 
                                onChange={handleChange} 
                                className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11" 
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="unit" className="text-slate-700 font-semibold flex items-center gap-1.5">
                                {t('data_hub.dialog.labels.unit')}
                            </Label>
                            <Input 
                                id="unit" 
                                placeholder={t('data_hub.dialog.placeholders.unit')} 
                                value={formData.unit || ''} 
                                onChange={handleChange} 
                                className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11" 
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2">
                            <Label htmlFor="year" className="text-slate-700 font-semibold flex items-center gap-1.5">
                                <Calendar className="h-4 w-4 text-slate-400" /> {t('data_hub.dialog.labels.year')}
                            </Label>
                            <Input 
                                id="year" 
                                type="number" 
                                value={formData.year || ''} 
                                onChange={handleChange} 
                                className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11" 
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="source" className="text-slate-700 font-semibold flex items-center gap-1.5">
                                <LinkIcon className="h-4 w-4 text-slate-400" /> {t('data_hub.dialog.labels.source')}
                            </Label>
                            <Input 
                                id="source" 
                                placeholder={t('data_hub.dialog.placeholders.source')} 
                                value={formData.source || ''} 
                                onChange={handleChange} 
                                className="bg-slate-50 border-slate-200 focus-visible:ring-blue-600 rounded-xl h-11" 
                            />
                        </div>
                    </div>
                </div>

                <div className="p-6 pt-2 bg-slate-50/30 border-t border-slate-100 flex justify-end gap-3">
                    <Button variant="ghost" className="text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl font-semibold" onClick={() => onOpenChange(false)}>
                        {t('data_hub.buttons.cancel')}
                    </Button>
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-6 shadow-md shadow-blue-600/20" onClick={handleSaveChanges} disabled={isSaving || !formData.metricKey || !formData.value}>
                        {isSaving ? t('data_hub.buttons.saving') : t('data_hub.buttons.save_metric')}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};


const DataHubPage = () => {
  // FIXED: Destructuring was the cause of the crash. Using t directly.
  const t = useTranslate(); 
  const [metrics, setMetrics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMetric, setEditingMetric] = useState(null);

  const fetchMetrics = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics`);
      setMetrics(response.data);
    } catch (error) {
      console.error("Failed to fetch metrics:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const handleSaveMetric = async (metricData) => {
    if (editingMetric) {
        await axios.patch(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics/${editingMetric.id}`, metricData);
    } else {
        await axios.post(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics`, metricData);
    }
    fetchMetrics();
  };

  const handleDeleteMetric = async (metricId) => {
    if (window.confirm(t('data_hub.alerts.delete_confirm'))) {
        try {
            await axios.delete(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics/${metricId}`);
            fetchMetrics();
        } catch (error) {
            alert(t('data_hub.alerts.delete_fail'));
        }
    }
  };

  const openAddDialog = () => {
    setEditingMetric(null);
    setIsDialogOpen(true);
  };

  const openEditDialog = (metric) => {
    setEditingMetric(metric);
    setIsDialogOpen(true);
  };

  // Note: If you need language detection for formatting, 
  // you'll need to check how useTranslate exposes the current language.
  const formatDate = (dateString) => new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
  });

  return (
    <div className="space-y-8 pb-10 max-w-[1600px] mx-auto">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            {t('data_hub.title')}
          </h1>
          <p className="text-slate-500 mt-2 max-w-2xl">
            {t('data_hub.description')}
          </p>
        </div>
        <div className="flex gap-3">
            <Button variant="outline" className="hidden sm:flex bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-blue-600 rounded-xl font-semibold shadow-sm">
                <Download className="h-4 w-4 mr-2" /> {t('data_hub.buttons.export')}
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 font-semibold rounded-xl h-11 px-5 transition-all" onClick={openAddDialog}>
                <FilePlus className="h-5 w-5 mr-2" /> {t('data_hub.buttons.add_metric')}
            </Button>
        </div>
      </div>

      {/* Main Table Card */}
      <Card className="border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
        
        {/* Table Controls (Search & Filter) */}
        <div className="bg-slate-50/80 border-b border-slate-100 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <CardTitle className="text-lg text-slate-800 font-bold px-2">{t('data_hub.table.title')}</CardTitle>
            <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                    placeholder={t('data_hub.table.search_placeholder')} 
                    className="pl-9 bg-white border-slate-200 focus-visible:ring-blue-600 rounded-xl h-10 w-full shadow-sm" 
                />
            </div>
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="border-slate-200 hover:bg-slate-50">
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs w-[30%]">{t('data_hub.table.columns.name')}</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs">{t('data_hub.table.columns.value')}</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs">{t('data_hub.table.columns.source')}</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs text-center">{t('data_hub.table.columns.year')}</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs">{t('data_hub.table.columns.date_logged')}</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase tracking-wider text-xs text-right pr-6">{t('data_hub.table.columns.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index} className="animate-pulse">
                      <TableCell><div className="h-4 w-3/4 bg-slate-200 rounded-md"></div></TableCell>
                      <TableCell><div className="h-4 w-1/2 bg-slate-200 rounded-md"></div></TableCell>
                      <TableCell><div className="h-4 w-2/3 bg-slate-100 rounded-md"></div></TableCell>
                      <TableCell><div className="h-4 w-8 bg-slate-100 rounded-md mx-auto"></div></TableCell>
                      <TableCell><div className="h-4 w-24 bg-slate-100 rounded-md"></div></TableCell>
                      <TableCell><div className="h-8 w-16 bg-slate-100 rounded-lg ml-auto"></div></TableCell>
                    </TableRow>
                  ))
                ) : metrics.length > 0 ? (
                  metrics.map((metric) => (
                    <TableRow key={metric.id} className="border-slate-100 hover:bg-slate-50/50 transition-colors group">
                      <TableCell className="font-bold text-slate-900">{metric.metricKey}</TableCell>
                      <TableCell>
                          <span className="font-semibold text-slate-700">{metric.value}</span>
                          {metric.unit && <span className="text-slate-500 text-xs ml-1 bg-slate-100 px-1.5 py-0.5 rounded-md">{metric.unit}</span>}
                      </TableCell>
                      <TableCell className="text-slate-600 truncate max-w-[200px]" title={metric.source || t('data_hub.table.manual_entry')}>
                          {metric.source || <span className="text-slate-400 italic">{t('data_hub.table.manual_entry')}</span>}
                      </TableCell>
                      <TableCell className="text-slate-600 text-center font-medium">
                          {metric.year || '-'}
                      </TableCell>
                      <TableCell className="text-slate-500 text-sm">
                          {formatDate(metric.createdAt)}
                      </TableCell>
                      <TableCell className="text-right pr-4">
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" onClick={() => openEditDialog(metric)}>
                                  <Pencil className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" onClick={() => handleDeleteMetric(metric.id)}>
                                  <Trash2 className="h-4 w-4" />
                              </Button>
                          </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan="6" className="text-center py-20">
                        <div className="flex flex-col items-center justify-center">
                            <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-slate-100">
                                <Database className="h-8 w-8 text-slate-300" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-800">{t('data_hub.table.empty.title')}</h3>
                            <p className="text-slate-500 max-w-sm mt-1 mb-6">{t('data_hub.table.empty.description')}</p>
                            <Button className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md" onClick={openAddDialog}>
                                <FilePlus className="h-4 w-4 mr-2" /> {t('data_hub.buttons.add_first')}
                            </Button>
                        </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <MetricFormDialog 
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        metric={editingMetric}
        onSave={handleSaveMetric}
      />
    </div>
  );
};

export default DataHubPage;