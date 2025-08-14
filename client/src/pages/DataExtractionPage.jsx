import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // Import useNavigate
import axios from 'axios';
import * as XLSX from 'xlsx';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Upload, Download, Loader2, Leaf, Wand2, Save, CheckCircle } from 'lucide-react';

// ... (esgQuotes array and other components remain the same) ...
const esgQuotes = [
  "The future is green energy, sustainability, renewable energy.",
  "Good ESG performance is a sign of a well-managed company.",
  "Sustainability is no longer about doing less harm. It's about doing more good.",
];

const DataExtractionPage = () => {
  const navigate = useNavigate(); // Initialize useNavigate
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

  // ... (useEffect, handleFileChange, handleTextChange, processExtractedData, handleDownloadExcel, handleSubmit functions remain the same) ...
  useEffect(() => {
    if (isLoading) {
      const randomIndex = Math.floor(Math.random() * esgQuotes.length);
      setQuote(esgQuotes[randomIndex]);
    }
  }, [isLoading]);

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
        setError("Please provide a prompt and either a file or text content.");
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
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      processExtractedData(response.data);
    } catch (err) {
      setError('Failed to extract data. The AI could not process the request.');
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
      setIsSuccessOpen(true); // Show success dialog
    } catch (error) {
      console.error("Failed to save data to hub:", error);
      alert("Error: Could not save data.");
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleGoToDataHub = () => {
    setIsSuccessOpen(false);
    navigate('/app/data-hub');
  };

  return (
    <div className="space-y-6">
      {/* ... (The rest of the component JSX remains the same, with the new dialogs added at the end) ... */}
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold">AI-Powered Data Extraction</h1>
      </div>
      <p className="text-gray-500">
        Automatically pull key ESG data from your documents. Simply upload a file or paste text, tell the AI what you're looking for, and let it do the work.
      </p>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <Card>
          <CardHeader>
            <CardTitle>1. Provide Your Data</CardTitle> <br />
            <CardDescription>Upload a PDF document or paste text content below.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="prompt">What data do you want to extract?</Label>
              <Input id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g., Extract total energy consumption in MWh" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fileUpload">Upload a Document (PDF)</Label>
              <div className="flex items-center justify-center w-full">
                <label htmlFor="fileUpload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-50">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="w-8 h-8 mb-2 text-gray-500" />
                    <p className="text-sm text-gray-500"><span className="font-semibold">Click to upload</span> or drag & drop</p>
                  </div>
                  <Input id="fileUpload" type="file" className="hidden" onChange={handleFileChange} accept=".pdf" />
                </label>
              </div>
              {file && <p className="text-sm text-gray-600 mt-2">Selected file: {file.name}</p>}
            </div>
            <div className="relative">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-muted-foreground">Or</span></div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="textContent">Paste Email Content</Label>
              <Textarea id="textContent" rows={6} value={textContent} onChange={handleTextChange} placeholder="Paste the body of an email or other text here..." />
            </div>
            <Button type="button" onClick={handleSubmit} disabled={isLoading} className="w-full bg-green-700 hover:bg-green-800 text-white">
              <Wand2 className="h-4 w-4 mr-2" />
              {isLoading ? 'Extracting...' : 'Extract Data'}
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>2. Review Extracted Data</CardTitle> <br />
              <CardDescription>Verify the data extracted by the AI.</CardDescription>
            </div>
            
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 justify-center">
                <Button variant="outline" onClick={handleDownloadExcel} disabled={!extractedData || tableRows.length === 0}>
                    <Download className="h-4 w-4 mr-2 text-green-800" />
                    Download
                </Button>
                <Button variant="outline" className="bg-green-800 text-white" onClick={handleSaveToDataHub} disabled={!extractedData || isSaving}>
                    <Save className="h-4 w-4 mr-2 text-white" />
                    {isSaving ? 'Saving...' : 'Save to Data Hub'}
                </Button>
            </div>
            {extractedData ? (
              tableRows.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      {tableHeaders.map((header, index) => (
                        <TableHead key={index}>{header}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tableRows.map((row, rowIndex) => (
                      <TableRow key={rowIndex}>
                        {row.map((cell, cellIndex) => (
                          <TableCell key={cellIndex}>{String(cell)}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <p>The AI could not find structured data matching your request.</p>
                </div>
              )
            ) : (
              <div className="text-center py-12 text-gray-500">
                <p>Your extracted data will appear here.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
       {error && <p className="text-red-500 text-center mt-4">{error}</p>}
      <Dialog open={isLoading}>
        <DialogContent className="sm:max-w-md bg-white p-0" hideCloseButton>
          <DialogHeader className="p-6 pb-4 bg-green-100 rounded-t-lg">
            <div className="flex items-center gap-2">
              <Leaf className="h-6 w-6 text-green-800" />
              <DialogTitle className="text-xl font-bold text-green-900">Extracting Data</DialogTitle>
            </div>
            <DialogDescription className="text-green-800/90 pt-2">
              The AI is processing your document. This may take a moment.
            </DialogDescription>
          </DialogHeader>
          <div className="p-6 text-center">
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-16 w-16 animate-spin text-green-700" />
            </div>
            <p className="text-sm text-gray-500 italic">"{quote}"</p>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* --- Success Dialog --- */}
      <Dialog open={isSuccessOpen} onOpenChange={setIsSuccessOpen}>
        <DialogContent className="sm:max-w-md bg-white">
            <div className="flex flex-col items-center text-center p-6">
                <CheckCircle className="h-16 w-16 text-green-600 mb-4" />
                <DialogTitle className="text-xl font-bold">Success!</DialogTitle>
                <DialogDescription className="mt-2">
                    Your data has been successfully saved to the Data Hub.
                </DialogDescription>
                <Button variant="outline" className="mt-6 w-full bg-green-800 text-white" onClick={handleGoToDataHub}>Go To Data Hub</Button>
            </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DataExtractionPage;
