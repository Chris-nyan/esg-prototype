import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, Info, X } from 'lucide-react';

const CreateSurveyPage = () => {
    const navigate = useNavigate();
    const { surveyId } = useParams(); // Get the surveyId from the URL
    const [stakeholders, setStakeholders] = useState([]);
    const [isSaving, setIsSaving] = useState(false);

    // Simple form state
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [organization, setOrganization] = useState('');
    const [role, setRole] = useState('');
    const [category, setCategory] = useState('');
    const [external, setExternal] = useState('');

    const handleAddStakeholder = () => {
        if (name && email && organization && role && category && external) {
            const newStakeholder = { name, email, organization, role, category, external };
            setStakeholders([...stakeholders, newStakeholder]);
            // Clear form
            setName(''); setEmail(''); setOrganization(''); setRole(''); setCategory(''); setExternal('');
        } else {
            alert('Please fill all fields');
        }
    };

    const handleRemoveStakeholder = (indexToRemove) => {
        setStakeholders(stakeholders.filter((_, index) => index !== indexToRemove));
    };

    // --- THIS IS THE NEW FUNCTION ---
    const handleContinue = async () => {
        if (stakeholders.length === 0) {
            alert("Please add at least one stakeholder.");
            return;
        }
        setIsSaving(true);
        try {
            // Save the stakeholders to the database
            //   await axios.post(`http://localhost:3001/api/surveys/${surveyId}/stakeholders`, {
            //     stakeholders: stakeholders,
            //   });
            await axios.post(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}/stakeholders`, {
                stakeholders: stakeholders,
            });

            // Navigate to the next step
            navigate(`/app/schedule-survey/${surveyId}`);
        } catch (error) {
            console.error("Failed to save stakeholders:", error);
            alert("Error: Could not save stakeholders.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Create Survey</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {/* Left Stepper */}
                <div className="col-span-1">
                    <ul className="space-y-4">
                        <li className="flex items-center">
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white mr-4">1</span>
                            <span className="font-semibold text-green-600">Add stakeholders</span>
                        </li>
                        <li className="flex items-center">
                            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-200 text-gray-500 mr-4">2</span>
                            <span className="text-gray-500">Schedule survey</span>
                        </li>
                    </ul>
                </div>

                {/* Right Content */}
                <div className="col-span-3">
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-lg font-semibold">Add new stakeholder</h2>
                                    <Info className="h-4 w-4 text-gray-400" />
                                </div>
                                <Button variant="outline"><Upload className="h-4 w-4 mr-2" /> Bulk upload stakeholders</Button>
                            </div>

                            <div className="grid grid-cols-2 gap-6 mb-6">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Name *</Label>
                                    <Input id="name" placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="role">Role *</Label>
                                    <Input id="role" placeholder="Role" value={role} onChange={e => setRole(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email *</Label>
                                    <Input id="email" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="category">Category *</Label>
                                    <Select onValueChange={setCategory} value={category}>
                                        <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                                        <SelectContent className="bg-white shadow-xl border">
                                            <SelectItem value="investor">Investor</SelectItem>
                                            <SelectItem value="employee">Employee</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="organization">Organization *</Label>
                                    <Input id="organization" placeholder="Organization" value={organization} onChange={e => setOrganization(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="external">External *</Label>
                                    <Select onValueChange={setExternal} value={external}>
                                        <SelectTrigger><SelectValue placeholder="External" /></SelectTrigger>
                                        <SelectContent className="bg-white shadow-xl border">
                                            <SelectItem value="yes">Yes</SelectItem>
                                            <SelectItem value="no">No</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <Button className="w-full" onClick={handleAddStakeholder}>Add Stakeholder</Button>
                        </CardContent>
                    </Card>

                    <Card className="mt-6">
                        <CardContent className="p-6">
                            <h3 className="font-semibold mb-4">Added</h3>
                            {stakeholders.length === 0 ? (
                                <div className="text-center text-gray-500 py-12">
                                    <p>No stakeholders added yet</p>
                                </div>
                            ) : (
                                <ul className="space-y-2">
                                    {stakeholders.map((s, i) => (
                                        <li key={i} className="flex justify-between items-center p-2 border rounded">
                                            <span>{s.name} - {s.email}</span>
                                            <Button variant="ghost" size="icon" onClick={() => handleRemoveStakeholder(i)}>
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <p className="text-sm text-gray-500 mt-4">Added total of {stakeholders.length} stakeholder(s)</p>
                        </CardContent>
                    </Card>

                    <div className="flex justify-between mt-8">
                        <Button variant="outline" onClick={() => navigate('/app/surveys')}>Back to survey dashboard</Button>
                        {/* --- THIS BUTTON IS NOW FIXED --- */}
                        <Button onClick={handleContinue} disabled={stakeholders.length === 0 || isSaving}>
                            {isSaving ? 'Saving...' : 'Continue to next step'}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CreateSurveyPage;
