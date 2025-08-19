import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Import our new professional layout
import AppLayout from './components/layout/AppLayout';

// Pages
import LoginPage from './pages/LoginPage';
import MaterialityAssessmentPage from './pages/MaterialityAssessmentPage';
<<<<<<< Updated upstream
=======
import SurveyDashboardPage from './pages/SurveyDashboardPage';
import AllSurveysPage from './pages/AllSurveysPage'; // Import the new page
import SurveyRepositoryPage from './pages/SurveyRepositoryPage'; // Import the new page
import CreateSurveyPage from './pages/CreateSurveyPage';
import ScheduleSurveyPage from './pages/ScheduleSurveyPage';
import PublicSurveyPage from './pages/PublicSurveyPage'; // Import the new public page
import DataExtractionPage from './pages/DataExtractionPage'; // Import the new data extraction page
import DataHubPage from './pages/DataHubPage'; // Import the new data hub page
import FrameworkSelectionPage from './pages/FrameworkSelectionPage'; // Import the new framework selection page
import ConfigureReportPage from './pages/ConfigureReportPage'; // Import the new report configuration page
import ComplianceLevelPage from './pages/ComplianceLevelPage'; // Import the new compliance level page
import FinalizeTopicsPage from './pages/FinalizeTopicsPage'; // Import the new finalize topics page
>>>>>>> Stashed changes

// This is a simple protected route component
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected Routes now use the new AppLayout */}
        <Route 
          path="/app" 
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<MaterialityAssessmentPage />} />
          <Route path="materiality-assessment" element={<MaterialityAssessmentPage />} />
<<<<<<< Updated upstream
=======
          <Route path="surveys" element={<SurveyDashboardPage />} />
          <Route path="surveys/all" element={<AllSurveysPage />} /> {/* Added route for all surveys */}
          <Route path="surveys/:surveyId" element={<SurveyRepositoryPage />} /> {/* Added route for survey details */}
          <Route path="create-survey/:surveyId" element={<CreateSurveyPage />} />
          <Route path="schedule-survey/:surveyId" element={<ScheduleSurveyPage />} />
          <Route path="data-extraction" element={<DataExtractionPage />} /> {/* Added data extraction page */}
          <Route path="data-hub" element={<DataHubPage />} />{/* Added data hub page */}
          <Route path="report/finalize/:surveyId" element={<FinalizeTopicsPage />} /> {/* Added new route */}
          <Route path="report/start" element={<FrameworkSelectionPage />} /> {/* Added framework selection page */}
          <Route path="report/configure/:framework" element={<ConfigureReportPage />} />  {/* Added report configuration page */}
          <Route path="report/compliance" element={<ComplianceLevelPage />} /> {/* Added compliance level page */}
>>>>>>> Stashed changes
        </Route>

        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;