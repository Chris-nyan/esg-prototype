import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import ProgressStepper from '@/components/common/ProgressStepper';
import { cn } from '@/lib/utils';
import { ArrowRight } from 'lucide-react';

// Data for the frameworks
const frameworks = [
    {
        id: 'gri',
        name: 'Global Reporting Initiative',
        logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRPjA9ExT5L22bbdgGg4v0AbogpGmdvS-KUxw&s',
        description: 'Helps you communicate your impacts on key sustainability issues with a broad range of stakeholders.',
        points: [
            'Applicable across industries, countries, and company sizes.',
            'The most widely adopted standards for sustainability reporting globally.'
        ],
    },
    {
        id: 'sasb',
        name: 'SASB Standards',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/9/91/SASB_Logo_RGB-Reg-tm.jpg',
        description: 'Focuses on disclosing financially material sustainability information to investors and financial markets.',
        points: [
            'Industry-specific standards for 77 industries.',
            'Designed to be decision-useful for investors.'
        ],
    }
];

const FrameworkSelectionPage = () => {
    const navigate = useNavigate();
    const [selectedFramework, setSelectedFramework] = useState(frameworks[0]); // Default to GRI

    return (
        <div className="space-y-8">
            <ProgressStepper currentStep={2} currentSubStep={2.1} />

            <div>
                <h1 className="text-3xl font-bold">Select a Framework</h1>
                <p className="text-gray-500 mt-1">Choose the reporting standard that best fits your business needs. Click on an option to learn more.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left Column: Framework List */}
                <div className="md:col-span-1">
                    <h2 className="font-semibold mb-2 px-2">Reporting Standards</h2>
                    <div className="space-y-2">
                        {frameworks.map(fw => (
                            <button
                                variant="outline"
                                key={fw.id}
                                onClick={() => setSelectedFramework(fw)}
                                className={cn(
                                    "w-full p-4 flex items-center gap-4 text-left rounded-lg border transition-all",
                                    selectedFramework.id === fw.id 
                                        ? "bg-white shadow border-green-600 ring-2 ring-green-100" 
                                        : "bg-gray-50 hover:bg-gray-100"
                                )}
                            >
                                <img src={fw.logo} alt={`${fw.name} Logo`} className="h-12 w-12 object-contain" />
                                <span className="font-semibold text-sm">{fw.name}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Right Column: Framework Details */}
                <div className="md:col-span-2">
                    <Card className="min-h-full">
                        <CardContent className="p-6 flex flex-col items-center justify-center text-center h-full">
                            <img src={selectedFramework.logo} alt={`${selectedFramework.name} Logo`} className="h-20 w-20 object-contain mb-4" />
                            <h2 className="text-xl font-bold mb-2">{selectedFramework.name}</h2>
                            <p className="text-gray-600 mb-4 max-w-md">{selectedFramework.description}</p>
                            <ul className="list-disc list-inside text-left text-sm text-gray-500 space-y-1 mb-6">
                                {selectedFramework.points.map(point => <li key={point}>{point}</li>)}
                            </ul>
                            <Button variant="outline" size="lg" onClick={() => navigate(`/app/report/configure/${selectedFramework.id}`)}>
                                Get Started <ArrowRight className="h-4 w-4 ml-2" />
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default FrameworkSelectionPage;
