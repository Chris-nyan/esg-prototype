import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '@/services/api'; // Make sure this path is correct

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

const ScheduleSurveyPage = () => {
    const { surveyId } = useParams();
    const navigate = useNavigate();

    // --- THIS IS THE CHANGE ---
    // The form fields are now pre-populated with professional placeholder text.
    const [emailSubject, setEmailSubject] = useState('Invitation to Participate: RecyGlo ESG Materiality Survey');
    const [emailHeadline, setEmailHeadline] = useState('Your Voice Matters: Help Shape Our Sustainability Priorities');
    const [emailContent, setEmailContent] = useState(
        `At RecyGlo, we are proud to have you as one of our key stakeholders. As part of our sustainability reporting process, we are reaching out to gather your views as to the key sustainability topics we should report on.
    
This will help us to not only produce a better report but also to become a more sustainable company by focusing our attention to the most important issues!

Please let us know what you think by participating in this short survey.`
    );

    const [isLaunching, setIsLaunching] = useState(false);

    const handleLaunchSurvey = async () => {
        if (!emailSubject || !emailHeadline || !emailContent) {
            alert("Please fill all email fields.");
            return;
        }
        setIsLaunching(true);
        try {
            //   await axios.post(`http://localhost:3001/api/surveys/${surveyId}/launch`, {
            //     emailSubject,
            //     emailHeadline,
            //     emailContent,
            //   });
            // await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}/launch`, {
            //     emailSubject,
            //     emailHeadline,
            //     emailContent,
            // });
            await api.post(`/api/surveys/${surveyId}/launch`, {
                emailSubject,
                emailHeadline,
                emailContent,
            });
            alert("Survey launched successfully!");
            navigate('/app/surveys'); // Redirect to the survey dashboard
        } catch (error) {
            console.error("Failed to launch survey:", error);
            alert("Error: Could not launch survey.");
        } finally {
            setIsLaunching(false);
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold">Schedule Survey</h1>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {/* Left Stepper */}
                <div className="col-span-1">
                    <ul className="space-y-4">
                        <li className="flex items-center text-gray-500">
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-200 mr-4">1</span>
                            <span>Add stakeholders</span>
                        </li>
                        <li className="flex items-center text-green-600">
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white mr-4">2</span>
                            <span className="font-semibold">Schedule survey</span>
                        </li>
                    </ul>
                </div>

                {/* Right Content */}
                <div className="col-span-3">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Form */}
                        <Card>
                            <CardContent className="p-6 space-y-4">
                                <div>
                                    <Label htmlFor="subject">Email Subject *</Label>
                                    <Input id="subject" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
                                </div>
                                <div>
                                    <Label htmlFor="headline">Headline *</Label>
                                    <Input id="headline" value={emailHeadline} onChange={(e) => setEmailHeadline(e.target.value)} />
                                </div>
                                <div>
                                    <Label htmlFor="content">Content *</Label>
                                    <Textarea id="content" rows={8} value={emailContent} onChange={(e) => setEmailContent(e.target.value)} />
                                </div>
                            </CardContent>
                        </Card>
                        {/* Preview */}
                        <Card className="bg-gray-50">
                            <CardContent className="p-6">
                                <h3 className="font-semibold mb-4">Preview</h3>
                                <div className="prose prose-sm max-w-none">
                                    <h1>{emailHeadline || "Headline"}</h1>
                                    <p className="whitespace-pre-wrap">{emailContent || "Your email content will appear here..."}</p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                    <div className="flex justify-between mt-8">
                        <Button variant="outline" onClick={() => navigate(`/app/create-survey/${surveyId}`)}>
                            Back to edit stakeholders
                        </Button>
                        <Button onClick={handleLaunchSurvey} disabled={isLaunching}>
                            {isLaunching ? 'Launching...' : 'Launch survey'}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ScheduleSurveyPage;
