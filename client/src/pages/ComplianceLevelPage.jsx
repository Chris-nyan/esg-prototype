import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import api from '@/services/api';
import ProgressStepper from '@/components/common/ProgressStepper';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// Data for the compliance levels
const complianceOptions = [
    {
        id: 'in-accordance',
        title: 'GRI in accordance',
        description: "Reporting in accordance with the GRI Standards provides a comprehensive picture of an organization's most significant impacts and how it manages them. To be fully compliant, you must comply with all reporting requirements."
    },
    {
        id: 'in-reference',
        title: 'GRI reference',
        description: "Reporting with reference to the GRI Standards means you are using select standards to report specific information, but you have not met all the requirements to be 'in accordance'."
    },
    {
        id: 'none',
        title: 'None',
        description: "Select this option if you do not wish to align with a specific GRI compliance level at this time. You can still use the GRI framework as a guide for your reporting."
    }
];

const ComplianceLevelPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { framework, reportName, startDate, endDate } = location.state;
    const [complianceLevel, setComplianceLevel] = useState('in-accordance');
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const response = await api.post('/api/reports', {
                reportName,
                reportPeriodStart: startDate,
                reportPeriodEnd: endDate,
                standard: framework.toUpperCase(),
                complianceLevel,
            });
            const newReport = response.data;
            // Navigate to the next step, passing the compliance level
            navigate(`/app/report/${newReport.id}/disclosures`, { state: { complianceLevel } });
        } catch (error) {
            console.error("Failed to create report:", error);
            alert("Could not create report.");
        } finally {
            setIsSaving(false);
        }
    };

    const selectedOption = complianceOptions.find(opt => opt.id === complianceLevel);

    return (
        <div className="space-y-8">
            <ProgressStepper currentStep={2} currentSubStep={2.3} />
            
            <Card className="max-w-4xl mx-auto">
                <CardHeader>
                    <CardTitle className="text-2xl">Select your preferred level of compliance to {framework.toUpperCase()}</CardTitle>
                    <CardDescription>Read through the options below and select the extent to which you want to comply with the reporting recommendations.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column: Options */}
                    <RadioGroup value={complianceLevel} onValueChange={setComplianceLevel} className="space-y-3">
                        {complianceOptions.map(option => (
                            <Label 
                                key={option.id}
                                htmlFor={option.id} 
                                className={cn(
                                    "flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-all",
                                    complianceLevel === option.id && "bg-green-50 border-green-600 ring-2 ring-green-100"
                                )}
                            >
                                <RadioGroupItem value={option.id} id={option.id} />
                                {option.title}
                            </Label>
                        ))}
                    </RadioGroup>

                    {/* Right Column: Description */}
                    <div className="p-4 bg-gray-50 rounded-lg">
                        {selectedOption && (
                            <div>
                                <h3 className="font-semibold text-gray-800">You're selecting <span className="text-green-700">{selectedOption.title}</span></h3>
                                <p className="text-sm text-gray-600 mt-2">{selectedOption.description}</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
             <div className="flex justify-between max-w-4xl mx-auto">
                <Button variant="outline" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                </Button>
                <Button variant="outline" size="lg" onClick={handleSave} disabled={isSaving} className="text-green-700 hover-green-800 bg-green-50">
                    {isSaving ? 'Saving...' : 'Save & Continue'} <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
            </div>
        </div>
    );
};

export default ComplianceLevelPage;
