import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, PlusCircle, Eye, Search, MessageSquare, Trash2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

// --- THIS IS THE NEW, MORE RELIABLE COMPONENT FOR THE LABELS ---
const CustomYAxisTick = ({ x, y, payload }) => {
  // payload.value holds the topic name from the data
  const topicName = payload.value;
  if (!topicName || typeof topicName !== 'string') return null;

  const topicNameParts = topicName.split(' ');
  const firstLine = topicNameParts.slice(0, 3).join(' ');
  const secondLine = topicNameParts.slice(3).join(' ');

  return (
    // Use a <g> element to position the foreignObject correctly
    <g transform={`translate(${x},${y})`}>
      <foreignObject x={-165} y={-25} width="160" height="50">
        <div className="w-full h-full p-2 border bg-green-50 rounded-md flex items-center gap-2 text-left">
          <div className="font-bold text-sm text-gray-700">{payload.index + 1}</div>
          <div className="text-xs leading-tight text-gray-800">
            {firstLine}
            {secondLine && <br />}
            {secondLine}
          </div>
        </div>
      </foreignObject>
    </g>
  );
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-800 text-white p-2 rounded-md text-sm shadow-lg">
        <p>{`${label}`}</p>
        <p className="font-semibold">{`Average Score: ${payload[0].value.toFixed(1)}`}</p>
      </div>
    );
  }
  return null;
};


const SurveyDashboardPage = () => {
  const navigate = useNavigate();
  const [chartData, setChartData] = useState([]);
  const [surveyDetails, setSurveyDetails] = useState(null);
  const [stakeholders, setStakeholders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSurveyResults = async () => {
      setIsLoading(true);
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/surveys/results/latest`);
        setChartData(response.data.chartData);
        setSurveyDetails(response.data.surveyDetails);
        setStakeholders(response.data.surveyDetails?.recipients || []);
      } catch (error) {
        console.error("Failed to fetch survey results:", error);
      } finally {
        setIsLoading(false);
      }
    };

  useEffect(() => {
    fetchSurveyResults();
  }, []);

  const handleDeleteStakeholder = async (recipientId) => {
    if (window.confirm('Are you sure you want to delete this stakeholder?')) {
        try {
            await axios.delete(`${import.meta.env.VITE_API_URL}/api/surveys/recipients/${recipientId}`);
            fetchSurveyResults();
        } catch (error) {
            console.error("Failed to delete stakeholder:", error);
            alert("Could not delete stakeholder.");
        }
    }
  };

  if (isLoading) {
    return <div>Loading survey data...</div>;
  }

  if (!surveyDetails) {
    return (
        <div className="text-center">
            <h1 className="text-2xl font-bold">No active surveys found.</h1>
            <Button className="mt-4" onClick={() => navigate('/app/materiality-assessment')}>
                Create a New Survey
            </Button>
        </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Engage stakeholders</h1>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            <CardTitle>Stakeholder topic ranking</CardTitle>
            <Info className="h-4 w-4 text-gray-400" />
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              className="bg-green-50 text-green-800 border-green-200 hover:bg-green-100"
              onClick={() => navigate(`/app/surveys/${surveyDetails.id}`)}
            >
              <Eye className="h-4 w-4 mr-2" /> Current survey details
            </Button>
            <Button variant="outline" className="bg-green-50 text-green-800 border-green-200 hover:bg-green-100">
              <Download className="h-4 w-4 mr-2" /> Download chart
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap gap-4">
            {/* Survey Info Card */}
            <div className="p-4 rounded-lg bg-green-50 flex-1 min-w-[280px]">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold">{surveyDetails.title || 'Latest Survey'}</h3>
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">Active</span>
              </div>
              <p className="text-sm text-gray-500 mb-4">Displaying latest active survey</p>
              <div className="flex gap-8 text-sm">
                <div>
                  <p className="font-bold">{surveyDetails.respondedCount}</p>
                  <p className="text-gray-500">Responded</p>
                </div>
                <div>
                  <p className="font-bold">{surveyDetails.participantCount}</p>
                  <p className="text-gray-500">Participants</p>
                </div>
              </div>
            </div>

            {/* All Surveys Card */}
            <div className="p-4 rounded-lg bg-green-50 flex-1 min-w-[280px]">
              <h3 className="font-semibold mb-2">All surveys</h3>
              <div className="flex justify-between items-end">
                <div className="flex gap-4 text-sm">
                  <div><span className="font-bold">0</span> Drafts</div>
                  <div><span className="font-bold">0</span> Previous surveys</div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="bg-white" onClick={() => navigate('/app/materiality-assessment')}>
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create survey
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => navigate('/app/surveys/all')}>See all</Button>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Checkbox id="show-graph" defaultChecked />
              <label htmlFor="show-graph">Show graph</label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="internal-stakeholder" defaultChecked />
              <label htmlFor="internal-stakeholder">Internal stakeholder</label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="external-stakeholder" defaultChecked />
              <label htmlFor="external-stakeholder">External stakeholder</label>
            </div>
          </div>

          {/* Chart Section */}
          <div>
            <div className="flex justify-between text-sm text-gray-500 pl-[170px] pr-[30px]">
              <span>Less important</span>
              <span>More important</span>
            </div>
            <div className="w-full h-[350px]">
              {chartData.length > 0 ? (
                <ResponsiveContainer>
                  <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 14]} ticks={[0, 2, 4, 6, 8, 10, 12, 14]} axisLine={false} tickLine={false} />
                    <YAxis 
                      type="category" 
                      dataKey="name" 
                      width={160} 
                      tickLine={false} 
                      axisLine={false} 
                      tick={<CustomYAxisTick />}
                      interval={0}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{fill: 'transparent'}} />
                    <Bar dataKey="value" barSize={25} fill="#3b82f6" radius={[0, 10, 10, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  No responses yet.
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* --- Stakeholders Section --- */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Stakeholders</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input placeholder="Search stakeholder" className="pl-10" />
              </div>
              <Button onClick={() => navigate(`/app/create-survey/${surveyDetails.id}`)}>Add Stakeholder</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No</TableHead>
                <TableHead>Stakeholder Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Response Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stakeholders.map((stakeholder, index) => (
                <TableRow key={stakeholder.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{stakeholder.name || 'N/A'}</TableCell>
                  <TableCell>{stakeholder.category || 'N/A'}</TableCell>
                  <TableCell>{stakeholder.email}</TableCell>
                  <TableCell>
                    <span className={cn("px-2 py-1 rounded-full text-xs", stakeholder.isSubmitted ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800")}>
                      {stakeholder.isSubmitted ? 'Responded' : 'Awaiting'}
                    </span>
                  </TableCell>
                  <TableCell className="flex gap-2">
                    <Button variant="outline" size="sm">Resend survey</Button>
                    <Button variant="ghost" size="icon"><MessageSquare className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDeleteStakeholder(stakeholder.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default SurveyDashboardPage;
