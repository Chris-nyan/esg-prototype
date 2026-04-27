/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle2, Send, FileText, BookOpen, AlertTriangle } from 'lucide-react';
import { cn } from "@/lib/utils";

// 🔥 FIX 1: Updated Data Imports to match your new filenames
import universalRaw from "../data/universal.json";
import topicRaw from "../data/new_topic.json"; 
import sasbRaw from "../data/sasbTopics.json"; 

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
                const res = await axios.get(`${baseUrl}/api/reports/collab/${token}`);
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

    // 🔥 FIX 2: Updated logic to accurately extract questions & sub-questions
    const disclosureInfo = useMemo(() => {
        if (!requestData || !requestData.disclosureId) return null;
        
        const framework = requestData.framework?.toLowerCase() || 'gri';
        const targetId = String(requestData.disclosureId).trim(); 
        
        let rawSource = framework === 'sasb' ? sasbRaw : [...universalRaw, ...topicRaw];

        // 1. Find all rows associated with the requested ID
        const relatedRows = rawSource.filter(row => {
            const rowId = String(row.id).trim();
            if (framework === "sasb") {
                const match = rowId.match(/^([^.]+\.\d+)/);
                const parentId = match ? match[1] : rowId;
                return parentId === targetId || rowId.startsWith(targetId);
            } else {
               const parts = rowId.split('-');
               const parentId = parts.length > 2 ? parts.slice(0, 2).join('-') : rowId;
               return parentId === targetId || rowId === targetId || rowId.startsWith(`${targetId}-`);
            }
        });

        // If no matching rows are found in JSON, fallback to generic request
        if (relatedRows.length === 0) {
            return {
                title: targetId,
                guidance: "Please provide the requested data for this section.",
                questions: [{ uid: `${targetId}_0`, label: targetId, title: "Requested Information", subQuestion: "" }]
            };
        }

        // 2. Extract Data
        const title = relatedRows.find(r => r.disclosure || r.title)?.disclosure || relatedRows[0].title || targetId;
        const guidance = relatedRows.find(r => r.guidance)?.guidance || "";

        // 3. Map out the questions/sub-questions perfectly
        const questions = [];
        relatedRows.forEach((row, idx) => {
            // Avoid mapping purely category header rows into questions
            if (!row.group || row.id !== targetId || relatedRows.length === 1) {
                questions.push({
                    uid: `${targetId}_${idx}`, 
                    label: row.question || row.id,
                    title: row.title || row.question || row.id,
                    subQuestion: row.subQuestion || ""
                });
            }
        });

        // Safety fallback if grouping stripped everything
        if (questions.length === 0) {
            questions.push({ uid: `${targetId}_0`, label: targetId, title: title, subQuestion: "" });
        }

        return { title, guidance, questions };
    }, [requestData]);

    const handleSubmit = async () => {
        setSubmitting(true);
        try {
            // Combine all answers with their corresponding labels
            const combinedAnswer = disclosureInfo.questions
                .filter(q => answers[q.uid] && answers[q.uid].trim() !== "")
                .map(q => `[${q.label}]:\n${answers[q.uid]}`)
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
                        {requestData.message && (
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                 <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Message from Requester</h4>
                                 <p className="text-slate-700 italic">"{requestData.message}"</p>
                            </div>
                        )}

                        {disclosureInfo.guidance && (
                            <div className="flex gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl">
                                <BookOpen className="h-5 w-5 text-amber-600 shrink-0" />
                                <p className="text-amber-900/80 text-sm leading-relaxed">{disclosureInfo.guidance}</p>
                            </div>
                        )}

                        {/* 🔥 FIX 3: Renders actual questions & sub-questions */}
                        <div className="space-y-10 pt-4">
                            {disclosureInfo.questions.map((q) => (
                                <div key={q.uid} className="space-y-3 relative">
                                    <div className="mb-3">
                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                                            Requirement {q.label}
                                        </span>
                                        <label className="text-lg font-bold text-slate-800 leading-snug">
                                            {q.title}
                                        </label>
                                        {q.subQuestion && (
                                            <p className="text-sm font-medium text-blue-600 mt-1.5 whitespace-pre-wrap leading-relaxed">
                                                {q.subQuestion}
                                            </p>
                                        )}
                                    </div>
                                    <Textarea 
                                        rows={4} 
                                        className="w-full bg-slate-50 border-slate-200 focus-visible:bg-white rounded-xl p-5 min-h-[160px] shadow-inner text-base mt-2"
                                        placeholder="Enter data here..."
                                        value={answers[q.uid] || ""}
                                        onChange={(e) => setAnswers({...answers, [q.uid]: e.target.value})}
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="pt-4 border-t border-slate-100">
                            <Button 
                                onClick={handleSubmit} 
                                disabled={submitting || Object.values(answers).filter(v => v.trim()).length === 0}
                                className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg rounded-xl shadow-lg shadow-blue-600/20"
                            >
                                {submitting ? <Loader2 className="animate-spin h-5 w-5" /> : "Submit to Report"}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default ExternalResponsePage;