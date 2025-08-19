import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '@/services/api'; // Make sure this path is correct

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ThumbsUp, User, ArrowRight } from 'lucide-react';
import ProgressStepper from '@/components/common/ProgressStepper';
import { cn } from '@/lib/utils';

// Reusable component for displaying a ranked list of topics
const TopicRankingList = ({ title, topics, icon: Icon, selected, onClick }) => (
    <Card
        className={cn("cursor-pointer transition-all", selected ? "border-green-600 ring-2 ring-green-200" : "hover:border-gray-300")}
        onClick={onClick}
    >
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
                {Icon && <Icon className="h-5 w-5" />}
                {title}
            </CardTitle>
        </CardHeader>
        <CardContent>
            <ol className="list-decimal list-inside space-y-2 text-sm">
                {topics.map(topic => <li key={topic.id}>{topic.title}</li>)}
            </ol>
        </CardContent>
    </Card>
);


const FinalizeTopicsPage = () => {
    const { surveyId } = useParams();
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(true);
    const [adminRanking, setAdminRanking] = useState([]);
    const [stakeholderRanking, setStakeholderRanking] = useState([]);
    const [finalRankingSource, setFinalRankingSource] = useState('admin'); // 'admin' or 'stakeholder'

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                // const [detailsResponse, resultsResponse, allTopicsResponse] = await Promise.all([
                //     axios.get(`${import.meta.env.VITE_API_URL}/api/surveys/${surveyId}`),
                //     axios.get(`${import.meta.env.VITE_API_URL}/api/surveys/results/${surveyId}`),
                //     axios.get(`${import.meta.env.VITE_API_URL}/api/materiality/all-topics`)
                // ]);
                const [detailsResponse, resultsResponse, allTopicsResponse] = await Promise.all([
                    api.get(`/api/surveys/${surveyId}`),
                    api.get(`/api/surveys/results/${surveyId}`),
                    api.get('/api/materiality/all-topics')
                ]);

                const adminTopics = detailsResponse.data.topics.map(t => t.topic);
                setAdminRanking(adminTopics);

                if (resultsResponse.data.chartData) {
                    const rankedTopics = resultsResponse.data.chartData.map(result =>
                        allTopicsResponse.data.find(t => t.title === result.name)
                    ).filter(Boolean);
                    setStakeholderRanking(rankedTopics);
                }
            } catch (error) {
                console.error("Failed to fetch data:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [surveyId]);

    const finalRanking = finalRankingSource === 'admin' ? adminRanking : stakeholderRanking;

    if (isLoading) {
        return <div>Loading final rankings...</div>;
    }

    return (
        <div className="space-y-8">
            <ProgressStepper currentStep={1} currentSubStep={1.3} />

            <div>
                <h1 className="text-3xl font-bold">Finalize Material Topics</h1> <br />
                <h2 className="text-xl font-bold">Choose one to continue your reporting</h2>
                <p className="text-gray-500 mt-1">Review the final ranking from your stakeholder survey and choose the topic list you'd like to proceed with for your report.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Your Original Ranking */}
                <TopicRankingList
                    title="Your Original Ranking"
                    topics={adminRanking}
                    icon={User}
                    selected={finalRankingSource === 'admin'}
                    onClick={() => setFinalRankingSource('admin')}
                />

                {/* Stakeholder Ranking */}
                <TopicRankingList
                    title="Final Stakeholder Ranking"
                    topics={stakeholderRanking}
                    icon={ThumbsUp}
                    selected={finalRankingSource === 'stakeholder'}
                    onClick={() => setFinalRankingSource('stakeholder')}
                />
            </div>

            <Card className="bg-gray-50">
                <CardHeader>
                    <CardTitle>Final List for Reporting</CardTitle>
                    <CardDescription>
                        You have selected the <span className="font-bold text-gray-800">{finalRankingSource === 'admin' ? "Original Ranking" : "Stakeholder Ranking"}</span>.
                        This is the definitive list of topics that will be used to generate your report.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ol className="list-decimal list-inside space-y-2 font-semibold text-gray-700">
                        {finalRanking.map(topic => <li key={topic.id}>{topic.title}</li>)}
                    </ol>
                </CardContent>
            </Card>

            <div className="flex justify-end">
                <Button variant="outline" size="lg" onClick={() => navigate('/app/report/start')}>
                    Continue to Report Generation <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
            </div>
        </div>
    );
};

export default FinalizeTopicsPage;
