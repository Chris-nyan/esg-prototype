import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Import our new professional layout
import AppLayout from './components/layout/AppLayout';
import { LanguageProvider } from "./context/LanguageContext";
import { ThemeProvider } from "@/context/ThemeContext"

// Pages
import LoginPage from './pages/LoginPage';
import MaterialityAssessmentPage from './pages/MaterialityAssessmentPage';
import SurveyDashboardPage from './pages/SurveyDashboardPage';
import AllSurveysPage from './pages/AllSurveysPage'; // Import the new page
import SurveyRepositoryPage from './pages/SurveyRepositoryPage'; // Import the new page
import CreateSurveyPage from './pages/CreateSurveyPage';
import ScheduleSurveyPage from './pages/ScheduleSurveyPage';
import PublicSurveyPage from './pages/PublicSurveyPage'; // Import the new public page
import DataExtractionPage from './pages/DataExtractionPage'; // Import the new data extraction page
import DataHubPage from './pages/DataHubPage'; // Import the new data hub page
import ReportFrameworkPage from "./pages/ReportFrameworkPage"; // Import the new report framework page
import GriIntroductionPage from "./pages/GriIntroductionPage"; // Import the new GRI introduction page
import ReportSetupPage from "./pages/ReportSetupPage"; // Import the new GRI setup page
import ReportInfoPage from "./pages/ReportInfoPage";
import DataEntryPage from "./pages/DataEntryPage";
import DisclosureSelectionPage from './pages/DisclosureSelectionPage';
import ReportDesignPage from './pages/ReportDesignPage';
import ReportContentPage from './pages/ReportContentPage';
import ReportPreviewPage from './pages/ReportPreviewPage';
import ValidateReportPage from './pages/ValidateReportPage';
import SasbIntroductionPage from "./pages/SasbIntroductionPage";
import AllReportsPage from './pages/AllReportsPage';
import ExternalResponsePage from './pages/ExternalResponsePage'; // Import the new external response page
import DashboardPage from './pages/DashboardPage';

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
    <ThemeProvider>
    <LanguageProvider>
    <BrowserRouter>
      <Routes>
        {/* --- Public Routes --- */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/survey/:accessToken" element={<PublicSurveyPage />} /> {/* This is the new public route */}
        <Route path="/validate-report/:token" element={<ValidateReportPage />} />
        // Public route (Recipient clicks link in email)
        <Route path="/public/respond/:token" element={<ExternalResponsePage />} />

        {/* --- Protected Routes (for admins) --- */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/app/materiality-assessment" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="materiality-assessment" element={<MaterialityAssessmentPage />} />
          <Route path="surveys" element={<SurveyDashboardPage />} />
          <Route path="surveys/all" element={<AllSurveysPage />} /> {/* Added route for all surveys */}
          <Route path="reports" element={<AllReportsPage />} />
          <Route path="surveys/:surveyId" element={<SurveyRepositoryPage />} /> {/* Added route for survey details */}
          <Route path="create-survey/:surveyId" element={<CreateSurveyPage />} />
          <Route path="schedule-survey/:surveyId" element={<ScheduleSurveyPage />} />
          <Route path="data-extraction" element={<DataExtractionPage />} /> {/* Added data extraction page */}
          <Route path="data-hub" element={<DataHubPage />} />{/* Added data hub page */}
          <Route path="/app/report/:id" element={<ReportFrameworkPage />} />
          <Route path="/app/report/:id/gri" element={<GriIntroductionPage />} />
          <Route path="/app/report/:id/:framework/setup" element={<ReportSetupPage />} />
          <Route path="/app/report/:id/:framework/setup/info" element={<ReportInfoPage />} />
         <Route path="/app/report/:id/:framework/setup/select-disclosures" element={<DisclosureSelectionPage />} />
          <Route path="/app/report/:id/:framework/setup/data-entry" element={<DataEntryPage />} />
          // Inside your App.js or Routes file
          <Route path="/app/report/:id/design" element={<ReportDesignPage />} />
          <Route path="report/:id/content" element={<ReportContentPage />} />
          <Route path="report/:id/preview" element={<ReportPreviewPage />} />
          <Route path="/app/report/:id/sasb" element={<SasbIntroductionPage />} />
            
        </Route>

        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
    </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
