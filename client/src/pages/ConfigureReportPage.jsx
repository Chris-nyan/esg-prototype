import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ProgressStepper from '@/components/common/ProgressStepper';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

const ConfigureReportPage = () => {
    const navigate = useNavigate();
    const { framework } = useParams();
    const [reportName, setReportName] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [errors, setErrors] = useState({});

    const validate = () => {
        const newErrors = {};
        if (!reportName) newErrors.reportName = "Report name is required.";
        if (!startDate) newErrors.startDate = "Start date is required.";
        if (!endDate) newErrors.endDate = "End date is required.";
        if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
            newErrors.endDate = "End date cannot be earlier than the start date.";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleContinue = () => {
        if (validate()) {
            navigate('/app/report/compliance', { state: { framework, reportName, startDate, endDate } });
        }
    };

    return (
        <div className="space-y-8">
            <ProgressStepper currentStep={2} currentSubStep={2.2} />
            
            <Card className="max-w-3xl mx-auto">
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <img src={framework === 'gri' ? "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRPjA9ExT5L22bbdgGg4v0AbogpGmdvS-KUxw&s" : "https://upload.wikimedia.org/wikipedia/commons/9/91/SASB_Logo_RGB-Reg-tm.jpg"} alt="Framework Logo" className="h-8 w-8" />
                        <span className="font-semibold text-gray-600">{framework.toUpperCase()}</span>
                    </div>
                    <CardTitle className="text-2xl pt-2">Configure your report</CardTitle>
                    <CardDescription>Please provide a name and the reporting period for your new report.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="name">Report Name *</Label>
                        <Input 
                            id="name" 
                            value={reportName} 
                            onChange={e => setReportName(e.target.value)}
                            placeholder="e.g., Annual Sustainability Report 2025"
                            className={cn(errors.reportName && "border-red-500")}
                        />
                        {errors.reportName && <p className="text-sm text-red-500 mt-1">{errors.reportName}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label>Report Period *</Label>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Input 
                                    type="date" 
                                    value={startDate} 
                                    onChange={e => setStartDate(e.target.value)} 
                                    className={cn(errors.startDate && "border-red-500")}
                                />
                                {errors.startDate && <p className="text-sm text-red-500 mt-1">{errors.startDate}</p>}
                            </div>
                             <div>
                                <Input 
                                    type="date" 
                                    value={endDate} 
                                    onChange={e => setEndDate(e.target.value)} 
                                    className={cn(errors.endDate && "border-red-500")}
                                />
                                {errors.endDate && <p className="text-sm text-red-500 mt-1">{errors.endDate}</p>}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
            
            <div className="flex justify-between max-w-3xl mx-auto">
                <Button variant="outline" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                </Button>
                <Button variant="outline" size="lg" onClick={handleContinue}>
                    Continue To Next Step <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
            </div>
        </div>
    );
};

export default ConfigureReportPage;
