import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import api from '@/services/api'; // Make sure this path is correct

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import ProgressStepper from '@/components/common/ProgressStepper';
import { ArrowRight, Pencil, Globe, FileText, Plus } from 'lucide-react';

const SelectDisclosuresPage = () => {
    const { reportId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [questions, setQuestions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedQuestions, setSelectedQuestions] = useState(new Set());
    
    const complianceLevel = location.state?.complianceLevel || 'in-accordance';
    const isReadOnly = complianceLevel === 'in-accordance';

    useEffect(() => {
        const fetchQuestions = async () => {
            setIsLoading(true);
            try {
                // const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/reports/questions?standard=GRI`);
                const response = await api.get('/api/reports/questions?standard=GRI');
                setQuestions(response.data);
                
                if (isReadOnly) {
                    const allQuestionIds = new Set(response.data.map(q => q.id));
                    setSelectedQuestions(allQuestionIds);
                }

            } catch (error) {
                console.error("Failed to fetch questions:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchQuestions();
    }, [reportId, isReadOnly]);

    const handleToggleQuestion = (questionId) => {
        if (isReadOnly) return;
        
        setSelectedQuestions(prev => {
            const newSet = new Set(prev);
            if (newSet.has(questionId)) {
                newSet.delete(questionId);
            } else {
                newSet.add(questionId);
            }
            return newSet;
        });
    };

    if (isLoading) {
        return <div>Loading questions...</div>;
    }

    // For now, we'll manually group questions. A real app might have this in the data.
    const universalStandards = questions.slice(0, 3);
    const topicStandards = questions.slice(3);

    return (
        <div className="space-y-6">
            <ProgressStepper currentStep={2} currentSubStep={2.2} />
            
            <div className="p-4 bg-green-100 rounded-lg border border-green-200">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-xl font-bold text-green-800">Select disclosures</h1>
                        <p className="text-green-700/90 text-sm mt-1">All disclosures relevant to your materiality profile have been selected. If you would like to make a change or perhaps add topics from a different industry, you can do so now.</p>
                    </div>
                    <Button variant="outline" className="bg-white">
                        <Pencil className="h-4 w-4 mr-2"/>
                        Make Changes
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Globe className="h-5 w-5 text-blue-600" />
                                Universal Standards
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {universalStandards.map(q => (
                                <div key={q.id} className="flex items-center gap-3 p-2 rounded-md">
                                    <Checkbox 
                                        id={q.id}
                                        checked={selectedQuestions.has(q.id)}
                                        onCheckedChange={() => handleToggleQuestion(q.id)}
                                        disabled={isReadOnly}
                                    />
                                    <label htmlFor={q.id} className="text-sm text-gray-700"><span className="text-blue-600 font-medium">{q.text.split(' ')[0]}</span> {q.text.split(' ').slice(1).join(' ')}</label>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                    <Card className="bg-green-50/50">
                         <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base text-green-800">
                                Custom Disclosures
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Button variant="outline" className="w-full bg-white">
                                <Plus className="h-4 w-4 mr-2" />
                                New Custom Disclosure
                            </Button>
                        </CardContent>
                    </Card>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <FileText className="h-5 w-5 text-purple-600" />
                            Topic Standards
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        {topicStandards.map(q => (
                             <div key={q.id} className="flex items-center gap-3 p-2 rounded-md">
                                <Checkbox 
                                    id={q.id}
                                    checked={selectedQuestions.has(q.id)}
                                    onCheckedChange={() => handleToggleQuestion(q.id)}
                                    disabled={isReadOnly}
                                />
                                <label htmlFor={q.id} className="text-sm text-gray-700"><span className="text-purple-600 font-medium">{q.text.split(' ')[0]}</span> {q.text.split(' ').slice(1).join(' ')}</label>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
            
            <div className="flex justify-between items-center mt-8">
                <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>
                <Button size="lg" className="bg-gray-800 hover:bg-gray-900 text-white">
                    Looks good, continue to report <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
            </div>
        </div>
    );
};

export default SelectDisclosuresPage;
