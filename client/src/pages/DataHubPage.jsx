import React, { useState, useEffect } from 'react';
import axios from 'axios';
import api from '@/services/api'; // Make sure this path is correct

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FilePlus, Trash2, Pencil } from 'lucide-react';

// --- A new component for the Add/Edit form ---
const MetricFormDialog = ({ open, onOpenChange, metric, onSave }) => {
    const [formData, setFormData] = useState({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        // When the dialog opens, pre-fill the form if we are editing an existing metric
        if (metric) {
            setFormData(metric);
        } else {
            // Otherwise, start with an empty form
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
            onOpenChange(false); // Close the dialog on success
        } catch (error) {
            console.error("Failed to save metric:", error);
            alert("Could not save metric.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px] bg-white">
                <DialogHeader>
                    <DialogTitle>{metric ? 'Edit Metric' : 'Add New Metric'}</DialogTitle>
                    <DialogDescription>
                        {metric ? 'Make changes to your saved metric here.' : 'Manually add a new ESG data point to your hub.'}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="metricKey" className="text-right">Metric</Label>
                        <Input id="metricKey" value={formData.metricKey || ''} onChange={handleChange} className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="value" className="text-right">Value</Label>
                        <Input id="value" value={formData.value || ''} onChange={handleChange} className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="unit" className="text-right">Unit</Label>
                        <Input id="unit" value={formData.unit || ''} onChange={handleChange} className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="year" className="text-right">Year</Label>
                        <Input id="year" type="number" value={formData.year || ''} onChange={handleChange} className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="source" className="text-right">Source</Label>
                        <Input id="source" value={formData.source || ''} onChange={handleChange} className="col-span-3" />
                    </div>
                </div>
                <DialogFooter>
                    <Button className="text-green-900" variant="outline" onClick={handleSaveChanges} disabled={isSaving}>
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


const DataHubPage = () => {
  const [metrics, setMetrics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMetric, setEditingMetric] = useState(null);

  const fetchMetrics = async () => {
    setIsLoading(true);
    try {
      // const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics`);
      const response = await api.get('/api/data-hub/metrics');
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
        // Update existing metric
        await axios.patch(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics/${editingMetric.id}`, metricData);
    } else {
        // Create new metric
        await axios.post(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics`, metricData);
    }
    fetchMetrics(); // Refresh the table
  };

  const handleDeleteMetric = async (metricId) => {
    if (window.confirm("Are you sure you want to delete this metric?")) {
        try {
            await axios.delete(`${import.meta.env.VITE_API_URL}/api/data-hub/metrics/${metricId}`);
            fetchMetrics(); // Refresh the table
        } catch (error) {
            console.error("Failed to delete metric:", error);
            alert("Could not delete metric.");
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

  const formatDate = (dateString) => new Date(dateString).toLocaleDateString();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Data Hub</h1>
        <Button variant="outline" onClick={openAddDialog}>
          <FilePlus className="h-4 w-4 mr-2 text-green-800" />
          Add Metric Manually
        </Button>
      </div>
      <p className="text-gray-500">
        This is your central repository for all saved ESG data points. Review and manage your metrics here.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Saved ESG Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Metric</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Date Saved</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan="7" className="text-center">Loading data...</TableCell>
                </TableRow>
              ) : metrics.length > 0 ? (
                metrics.map((metric) => (
                  <TableRow key={metric.id}>
                    <TableCell className="font-medium">{metric.metricKey}</TableCell>
                    <TableCell>{metric.value}</TableCell>
                    <TableCell>{metric.unit || 'N/A'}</TableCell>
                    <TableCell>{metric.source || 'N/A'}</TableCell>
                    <TableCell>{metric.year || 'N/A'}</TableCell>
                    <TableCell>{formatDate(metric.createdAt)}</TableCell>
                    <TableCell className="text-right space-x-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(metric)}>
                            <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDeleteMetric(metric.id)}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan="7" className="text-center">No data saved to the hub yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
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
