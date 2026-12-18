/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useTranslate } from "@/hooks/useTranslate"; 
import * as XLSX from 'xlsx';
import { chargeForOutput } from '@/lib/credits';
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
            alert(t('data_hub.alerts.save_fail') || "Failed to save data.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[480px] bg-white dark:bg-slate-900 rounded-2xl border-slate-200 dark:border-slate-800 shadow-2xl p-0 overflow-hidden transition-colors duration-300">
                <div className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 p-6 pb-5 transition-colors">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            {metric ? <Pencil className="h-5 w-5 text-blue-600 dark:text-blue-400" /> : <FilePlus className="h-5 w-5 text-blue-600 dark:text-blue-400" />}
                            {metric ? (t('data_hub.dialog.edit_title') || "Edit Metric") : (t('data_hub.dialog.add_title') || "Add Metric")}
                        </DialogTitle>
                        <DialogDescription className="text-slate-500 dark:text-slate-400 mt-1">
                            {metric ? (t('data_hub.dialog.edit_desc') || "Update your data point details.") : (t('data_hub.dialog.add_desc') || "Manually add a new data point to your hub.")}
                        </DialogDescription>
                    </DialogHeader>
                </div>
                
                <div className="p-6 space-y-5">
                    <div className="space-y-2">
                        <Label htmlFor="metricKey" className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                            <Activity className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {t('data_hub.dialog.labels.name') || "Metric Name"}
                        </Label>
                        <Input 
                            id="metricKey" 
                            placeholder={t('data_hub.dialog.placeholders.name') || "e.g., Total Energy Consumption"} 
                            value={formData.metricKey || ''} 
                            onChange={handleChange} 
                            className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" 
                        />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2">
                            <Label htmlFor="value" className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                                <Hash className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {t('data_hub.dialog.labels.value') || "Value"}
                            </Label>
                            <Input 
                                id="value" 
                                placeholder={t('data_hub.dialog.placeholders.value') || "e.g., 450"} 
                                value={formData.value || ''} 
                                onChange={handleChange} 
                                className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" 
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="unit" className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                                {t('data_hub.dialog.labels.unit') || "Unit (Optional)"}
                            </Label>
                            <Input 
                                id="unit" 
                                placeholder={t('data_hub.dialog.placeholders.unit') || "e.g., kWh"} 
                                value={formData.unit || ''} 
                                onChange={handleChange} 
                                className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" 
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2">
                            <Label htmlFor="year" className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                                <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {t('data_hub.dialog.labels.year') || "Year"}
                            </Label>
                            <Input 
                                id="year" 
                                type="number" 
                                value={formData.year || ''} 
                                onChange={handleChange} 
                                className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" 
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="source" className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                                <LinkIcon className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {t('data_hub.dialog.labels.source') || "Source"}
                            </Label>
                            <Input 
                                id="source" 
                                placeholder={t('data_hub.dialog.placeholders.source') || "e.g., Utility Bill"} 
                                value={formData.source || ''} 
                                onChange={handleChange} 
                                className="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-11 transition-colors" 
                            />
                        </div>
                    </div>
                </div>

                <div className="p-6 pt-2 bg-slate-50/30 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3 transition-colors">
                    <Button variant="ghost" className="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-semibold transition-colors" onClick={() => onOpenChange(false)}>
                        {t('data_hub.buttons.cancel') || "Cancel"}
                    </Button>
                    <Button className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold rounded-xl px-6 shadow-md shadow-blue-600/20 transition-colors" onClick={handleSaveChanges} disabled={isSaving || !formData.metricKey || !formData.value}>
                        {isSaving ? (t('data_hub.buttons.saving') || "Saving...") : (t('data_hub.buttons.save_metric') || "Save Metric")}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

const DataHubPage = () => {
  const t = useTranslate(); 
  const [metrics, setMetrics] = useState([]);

  // Export all ESG data to Excel (a "snapshot" output: priced in credits, free to re-download).
  const handleExport = async () => {
    if (!(await chargeForOutput({ refType: 'data_hub', format: 'xlsx', t }))) return;
    const rows = metrics.map((m) => ({ Metric: m.metricKey, Value: m.value, Unit: m.unit || '', Year: m.year || '', Source: m.source || '', Added: m.createdAt }));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), 'ESG data');
    XLSX.writeFile(book, `esg-data-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };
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
    if (window.confirm(t('data_hub.alerts.delete_confirm') || "Are you sure you want to delete this metric?")) {
        try {
            await axios.delete(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics/${metricId}`);
            fetchMetrics();
        } catch (error) {
            alert(t('data_hub.alerts.delete_fail') || "Failed to delete metric.");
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

  const formatDate = (dateString) => new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
  });

  return (
    <div className="space-y-8 pb-10 max-w-[1600px] mx-auto transition-colors duration-300">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-3">
            {t('data_hub.title')}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 max-w-2xl">
            {t('data_hub.description')}
          </p>
        </div>
        <div className="flex gap-3">
            <Button variant="outline" onClick={handleExport} disabled={!metrics.length} className="hidden sm:flex bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl font-semibold shadow-sm transition-colors">
                <Download className="h-4 w-4 mr-2" /> {t('data_hub.buttons.export') || "Export CSV"}
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white shadow-md shadow-blue-600/20 font-semibold rounded-xl h-11 px-5 transition-all" onClick={openAddDialog}>
                <FilePlus className="h-5 w-5 mr-2" /> {t('data_hub.buttons.add_metric') || "Add Metric"}
            </Button>
        </div>
      </div>

      {/* Main Table Card */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden bg-white dark:bg-slate-900 transition-colors">
        
        {/* Table Controls (Search & Filter) */}
        <div className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 transition-colors">
            <CardTitle className="text-lg text-slate-800 dark:text-slate-100 font-bold px-2">{t('data_hub.table.title') || "Stored Metrics"}</CardTitle>
            <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                <Input 
                    placeholder={t('data_hub.table.search_placeholder') || "Search metrics..."} 
                    className="pl-9 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:text-slate-200 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded-xl h-10 w-full shadow-sm transition-colors" 
                />
            </div>
        </div>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-slate-900/50 transition-colors">
                <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs w-[30%]">{t('data_hub.table.columns.name') || "Metric Name"}</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">{t('data_hub.table.columns.value') || "Value"}</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">{t('data_hub.table.columns.source') || "Source"}</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs text-center">{t('data_hub.table.columns.year') || "Year"}</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs">{t('data_hub.table.columns.date_logged') || "Date Logged"}</TableHead>
                  <TableHead className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-xs text-right pr-6">{t('data_hub.table.columns.actions') || "Actions"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index} className="animate-pulse border-slate-100 dark:border-slate-800">
                      <TableCell><div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded-md"></div></TableCell>
                      <TableCell><div className="h-4 w-1/2 bg-slate-200 dark:bg-slate-700 rounded-md"></div></TableCell>
                      <TableCell><div className="h-4 w-2/3 bg-slate-100 dark:bg-slate-800 rounded-md"></div></TableCell>
                      <TableCell><div className="h-4 w-8 bg-slate-100 dark:bg-slate-800 rounded-md mx-auto"></div></TableCell>
                      <TableCell><div className="h-4 w-24 bg-slate-100 dark:bg-slate-800 rounded-md"></div></TableCell>
                      <TableCell><div className="h-8 w-16 bg-slate-100 dark:bg-slate-800 rounded-lg ml-auto"></div></TableCell>
                    </TableRow>
                  ))
                ) : metrics.length > 0 ? (
                  metrics.map((metric) => (
                    <TableRow key={metric.id} className="border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors group">
                      <TableCell className="font-bold text-slate-900 dark:text-slate-200">{metric.metricKey}</TableCell>
                      <TableCell>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{metric.value}</span>
                          {metric.unit && <span className="text-slate-500 dark:text-slate-400 text-xs ml-1 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md">{metric.unit}</span>}
                      </TableCell>
                      <TableCell className="text-slate-600 dark:text-slate-400 truncate max-w-[200px]" title={metric.source || (t('data_hub.table.manual_entry') || "Manual Entry")}>
                          {metric.source || <span className="text-slate-400 dark:text-slate-500 italic">{t('data_hub.table.manual_entry') || "Manual Entry"}</span>}
                      </TableCell>
                      <TableCell className="text-slate-600 dark:text-slate-400 text-center font-medium">
                          {metric.year || '-'}
                      </TableCell>
                      <TableCell className="text-slate-500 dark:text-slate-400 text-sm">
                          {formatDate(metric.createdAt)}
                      </TableCell>
                      <TableCell className="text-right pr-4">
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors" onClick={() => openEditDialog(metric)}>
                                  <Pencil className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors" onClick={() => handleDeleteMetric(metric.id)}>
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
                            <div className="h-16 w-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 border border-slate-100 dark:border-slate-700 transition-colors">
                                <Database className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">{t('data_hub.table.empty.title') || "No Data Found"}</h3>
                            <p className="text-slate-500 dark:text-slate-400 max-w-sm mt-1 mb-6">{t('data_hub.table.empty.description') || "Your central hub is empty. Add manual metrics or extract them from documents."}</p>
                            <Button className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl shadow-md transition-colors" onClick={openAddDialog}>
                                <FilePlus className="h-4 w-4 mr-2" /> {t('data_hub.buttons.add_first') || "Add First Metric"}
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