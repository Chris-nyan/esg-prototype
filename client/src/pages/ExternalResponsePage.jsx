/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle2, Send, FileText, BookOpen, AlertTriangle } from 'lucide-react';

// Data Imports - Ensure these paths are 100% correct
import universalRaw from "../data/universal.json";
import topicRaw from "../data/topic.json";
import sasbRaw from "../data/sasb.json"; 

const ExternalResponsePage = () => {
    const { token } = useParams();
    const [requestData, setRequestData] = useState(null);
    const [answers, setAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const baseUrl = import.meta.env.VITE_API_URL.replace(/\/$/, "");
                console.log("Fetching collab data for token:", token);
                
                const res = await axios.get(`${baseUrl}/api/reports/collab/${token}`);
                console.log("Server Response:", res.data);
                setRequestData(res.data);
            } catch (err) {
                console.error("API Error:", err);
                setError(err.response?.data?.error || "Connection failed");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [token]);

    const disclosureInfo = useMemo(() => {
        if (!requestData || !requestData.disclosureId) return null;
        
        const framework = requestData.framework?.toLowerCase() || 'gri';
        const targetId = requestData.disclosureId.trim(); 
        
        console.log(`Searching for ID: ${targetId} in ${framework}`);

        let rawSource = [];
        if (framework === 'sasb') {
            rawSource = sasbRaw;
        } else {
            rawSource = [...universalRaw, ...topicRaw];
        }

        // Logic fix: Some IDs in JSON might be "2-1" but you requested "2-1"
        // Others might be "2-1-a". We want BOTH.
        const relatedRows = rawSource.filter(row => {
            const rowId = String(row.id).trim();
            return rowId === targetId || 
                   rowId.startsWith(`${targetId}-`) || 
                   rowId.startsWith(`${targetId}.`) ||
                   rowId.startsWith(`${targetId} `);
        });

        console.log("Matching rows found:", relatedRows.length);

        if (relatedRows.length === 0) {
            // Fallback: If no sub-questions found, just create one generic question
            return {
                title: targetId,
                guidance: "Please provide the requested data for this section.",
                questions: [{ id: targetId, title: "Requested Information" }]
            };
        }

        const title = relatedRows.find(r => r.title && r.id === targetId)?.title || relatedRows[0].title || targetId;
        const guidance = relatedRows.find(r => r.guidance)?.guidance || "";

        return { title, guidance, questions: relatedRows };
    }, [requestData]);

    const handleSubmit = async () => {
        setSubmitting(true);
        try {
            const combinedAnswer = Object.entries(answers)
                .map(([id, text]) => `[${id}]: ${text}`)
                .join("\n\n");
            
            const baseUrl = import.meta.env.VITE_API_URL.replace(/\/$/, "");
            await axios.post(`${baseUrl}/api/reports/collab/${token}/respond`, {
                answer: combinedAnswer
            });
            setSubmitted(true);
        } catch (err) {
            alert("Error: " + (err.response?.data?.error || "Submission failed"));
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return (
        <div className="h-screen flex flex-col items-center justify-center bg-white">
            <Loader2 className="animate-spin text-blue-600 h-10 w-10" />
            <p className="mt-4 text-slate-500 font-medium">Validating link...</p>
        </div>
    );

    // If API worked but we couldn't even find a title/fallback
    if (error || !requestData || !disclosureInfo) return (
        <div className="h-screen flex flex-col items-center justify-center bg-white p-6 text-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
            <h1 className="text-xl font-bold text-slate-900">Link Invalid or Expired</h1>
            <p className="text-slate-500 mt-2 max-w-xs">{error || "The data request could not be loaded."}</p>
            <Button variant="outline" className="mt-6" onClick={() => window.location.reload()}>Try Again</Button>
        </div>
    );

    if (submitted) return (
        <div className="h-screen flex flex-col items-center justify-center space-y-4 bg-white px-6 text-center">
            <CheckCircle2 className="h-16 w-16 text-emerald-500" />
            <h1 className="text-2xl font-bold">Thank You!</h1>
            <p className="text-slate-500">Your data has been submitted for <strong>{requestData.reportName}</strong>.</p>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAFC] py-12 px-6">
            <div className="max-w-3xl mx-auto space-y-8">
                <div className="text-center space-y-2">
                    <h1 className="text-3xl font-bold text-slate-900">Information Request</h1>
                    <p className="text-slate-500">Report: <span className="font-semibold text-slate-700">{requestData.reportName}</span></p>
                </div>

                <Card className="shadow-xl rounded-2xl border-slate-200 overflow-hidden bg-white text-left">
                    <CardHeader className="bg-blue-600 text-white p-8">
                        <div className="flex items-center gap-4">
                            <FileText className="h-8 w-8" />
                            <div>
                                <p className="text-blue-100 text-xs font-bold uppercase">Disclosure {requestData.disclosureId}</p>
                                <CardTitle className="text-2xl">{disclosureInfo.title}</CardTitle>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-8 space-y-8">
                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                             <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Message from Requester</h4>
                             <p className="text-slate-700 italic">"{requestData.message || 'No message provided.'}"</p>
                        </div>

                        {disclosureInfo.guidance && (
                            <div className="flex gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl">
                                <BookOpen className="h-5 w-5 text-amber-600 shrink-0" />
                                <p className="text-amber-900/80 text-sm leading-relaxed">{disclosureInfo.guidance}</p>
                            </div>
                        )}

                        <div className="space-y-8">
                            {disclosureInfo.questions.map((q) => (
                                <div key={q.id} className="space-y-3">
                                    <label className="font-bold text-slate-800">Requirement {q.id}</label>
                                    <p className="text-sm text-slate-500">{q.title}</p>
                                    <Textarea 
                                        rows={4} 
                                        className="rounded-xl"
                                        placeholder="Enter data here..."
                                        value={answers[q.id] || ""}
                                        onChange={(e) => setAnswers({...answers, [q.id]: e.target.value})}
                                    />
                                </div>
                            ))}
                        </div>

                        <Button 
                            onClick={handleSubmit} 
                            disabled={submitting || Object.values(answers).filter(v => v.trim()).length === 0}
                            className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl"
                        >
                            {submitting ? <Loader2 className="animate-spin" /> : "Submit to Report"}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default ExternalResponsePage;