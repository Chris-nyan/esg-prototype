import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/services/api';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, PlusCircle, CheckCircle, FileText, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// ✅ Modal component
const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-40">
      <div className="bg-white p-6 rounded-lg shadow-lg w-80">
        <h2 className="text-lg font-bold mb-2">{title}</h2>
        <p className="text-sm mb-4">{message}</p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
          <Button className="bg-red-700 text-white" variant="outline" size="sm" onClick={onConfirm}>Delete</Button>
        </div>
      </div>
    </div>
  );
};

const AllSurveysPage = () => {
  const navigate = useNavigate();
  const [surveys, setSurveys] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // ✅ Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSurveyId, setSelectedSurveyId] = useState(null);

  useEffect(() => {
    const fetchSurveys = async () => {
      try {
        const response = await api.get('/surveys');
        setSurveys(response.data);
      } catch (error) {
        console.error("Failed to fetch surveys:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSurveys();
  }, []);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // ✅ Open modal before deleting
  const openDeleteModal = (surveyId) => {
    setSelectedSurveyId(surveyId);
    setIsModalOpen(true);
  };

  // ✅ Handle actual delete
  const handleDelete = async () => {
    try {
      await api.delete(`/surveys/${selectedSurveyId}`);
      // Remove the deleted survey from state
      setSurveys(prev => prev.filter(s => s.id !== selectedSurveyId));
    } catch (error) {
      console.error("Failed to delete survey:", error);
    } finally {
      setIsModalOpen(false);
      setSelectedSurveyId(null);
    }
  };

  const handleCancelDelete = () => {
    setIsModalOpen(false);
    setSelectedSurveyId(null);
  };

  const filteredSurveys = surveys.filter((survey) => {
    const matchesSearch = survey.title.toLowerCase().includes(searchTerm.toLowerCase());
    let matchesFilter = true;
    if (filter === "currentYear") {
      matchesFilter = new Date(survey.createdAt).getFullYear() === new Date().getFullYear();
    } else if (filter === "sent") {
      matchesFilter = survey.status === "sent";
    } else if (filter === "draft") {
      matchesFilter = survey.status === "draft";
    }
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Survey repository</h1>
        <Button onClick={() => navigate('/app/materiality-assessment')}>
          <PlusCircle className="h-4 w-4 mr-2" />
          Create survey
        </Button>
      </div>

      {/* Filters + Search */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">Quick filter:</p>
          {/* <Button variant={filter === "currentYear" ? "default" : "outline"} size="sm" onClick={() => setFilter("currentYear")}>Current year</Button> */}
          <Button variant={filter === "sent" ? "default" : "outline"} size="sm" className="text-green-600 border-green-200" onClick={() => setFilter("sent")}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Sent
          </Button>
          <Button variant={filter === "draft" ? "default" : "outline"} size="sm" className="text-orange-600 border-orange-200" onClick={() => setFilter("draft")}>
            <FileText className="h-4 w-4 mr-2" />
            Draft
          </Button>
          <Button variant={filter === "all" ? "default" : "outline"} size="sm" onClick={() => setFilter("all")}>View All</Button>
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Search" className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* Survey List */}
      {isLoading ? (
        <p>Loading surveys...</p>
      ) : filteredSurveys.length === 0 ? (
        <p className="text-gray-500">No surveys found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSurveys.map((survey) => (
            <Card key={survey.id}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold">{survey.title}</h3>
                  <span className={cn(
                    "text-xs font-medium px-2 py-1 rounded-full",
                    survey.status === 'draft' ? "bg-orange-100 text-orange-800" : "bg-green-100 text-green-800"
                  )}>
                    {survey.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-4">Created on {formatDate(survey.createdAt)}</p>

                {survey.status !== 'draft' && (
                  <div className="flex gap-8 text-sm mb-4">
                    <div>
                      <p className="font-bold">{survey.recipients.filter(r => r.isSubmitted).length}</p>
                      <p className="text-gray-500">Responded</p>
                    </div>
                    <div>
                      <p className="font-bold">{survey.recipients.length}</p>
                      <p className="text-gray-500">Participants</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 mt-4">
                  {survey.status === 'draft' ? (
                    <>
                      <Button className="flex-1" onClick={() => navigate(`/app/create-survey/${survey.id}`)}>Continue editing</Button>
                      <Button variant="destructive" className="flex-1 bg-red-700 text-white" onClick={() => openDeleteModal(survey.id)}>
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    </>
                  ) : (
                    <Button className="w-full" onClick={() => navigate(`/app/surveys/${survey.id}`)}>View details</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>

      {/* ✅ Confirmation Modal */}
      <ConfirmModal
        isOpen={isModalOpen}
        title="Delete Survey"
        message="Are you sure you want to delete this survey? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default AllSurveysPage;