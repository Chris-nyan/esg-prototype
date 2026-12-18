import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios'; //  1. IMPORT AXIOS HERE

// This automatically attaches the token to EVERY axios request in your entire app!
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Server returns 402 SUBSCRIPTION_REQUIRED when a company without an active subscription tries to change data
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 402 && error.response?.data?.code === 'SUBSCRIPTION_REQUIRED') {
      window.dispatchEvent(new CustomEvent('subscription-required', { detail: error.response.data }));
    }
    if (error.response?.status === 402 && error.response?.data?.code === 'INSUFFICIENT_CREDITS') {
      window.dispatchEvent(new CustomEvent('credits-insufficient', { detail: error.response.data }));
    }
    return Promise.reject(error);
  }
);

// Import Layouts
import AppLayout from './components/layout/AppLayout';
import AdminLayout from './components/layout/AdminLayout'; // NEW: Import your Admin Layout
import { LanguageProvider } from "./context/LanguageContext";
import { ThemeProvider } from "@/context/ThemeContext"

// Pages
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import AcceptInvitePage from './pages/auth/AcceptInvitePage';
import OnboardingPage from './pages/auth/OnboardingPage';
import PricingPage from './pages/auth/PricingPage';
import MaterialityAssessmentPage from './pages/MaterialityAssessmentPage';
import SurveyDashboardPage from './pages/SurveyDashboardPage';
import AllSurveysPage from './pages/AllSurveysPage'; 
import SurveyRepositoryPage from './pages/SurveyRepositoryPage'; 
import CreateSurveyPage from './pages/CreateSurveyPage';
import ScheduleSurveyPage from './pages/ScheduleSurveyPage';
import PublicSurveyPage from './pages/PublicSurveyPage'; 
import DataExtractionPage from './pages/DataExtractionPage'; 
import DataHubPage from './pages/DataHubPage'; 
import ReportFrameworkPage from "./pages/ReportFrameworkPage"; 
import GriIntroductionPage from "./pages/GriIntroductionPage"; 
import ReportSetupPage from "./pages/ReportSetupPage"; 
import ReportInfoPage from "./pages/ReportInfoPage";
import DataEntryPage from "./pages/DataEntryPage";
import DisclosureSelectionPage from './pages/DisclosureSelectionPage';
import ReportDesignPage from './pages/ReportDesignPage';
import ReportContentPage from './pages/ReportContentPage';
import ReportPreviewPage from './pages/ReportPreviewPage';
import ValidateReportPage from './pages/ValidateReportPage';
import SasbIntroductionPage from "./pages/SasbIntroductionPage";
import AllReportsPage from './pages/AllReportsPage';
import ExternalResponsePage from './pages/ExternalResponsePage'; 
import DashboardPage from './pages/DashboardPage';
import TeamManagementPage from './pages/TeamManagementPage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import BillingPage from './pages/BillingPage';
import CarbonModule from './modules/carbon/CarbonModule'; // carbon footprint module

// (Create these files later) ---
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import ManageCompaniesPage from './pages/admin/ManageCompaniesPage';
import ManageUsersPage from './pages/admin/ManageUsersPage';
import CompanyDetailsPage from './pages/admin/CompanyDetailsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminBillingPage from './pages/admin/AdminBillingPage';

//  UPGRADED: Smart Protected Route with Role Checking
const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem('token');
  const userRole = localStorage.getItem('userRole'); // We save this during login

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // If this route requires specific roles, and the user doesn't have it, kick them out!
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    // Send them to their correct dashboard based on who they actually are
    if (userRole === 'SUPER_ADMIN') {
      return <Navigate to="/admin/dashboard" replace />;
    } else {
      return <Navigate to="/app/dashboard" replace />;
    }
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
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route path="/accept-invite/:token" element={<AcceptInvitePage />} />
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute allowedRoles={['COMPANY_ADMIN']}>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />
        <Route path="/survey/:accessToken" element={<PublicSurveyPage />} />
        <Route path="/validate-report/:token" element={<ValidateReportPage />} />
        {/* Public route (Recipient clicks link in email) */}
        <Route path="/public/respond/:token" element={<ExternalResponsePage />} />

        {/* --- 🔥 CLIENT ROUTES (Protected for COMPANY_ADMIN & USER) --- */}
        <Route
          path="/app"
          element={
            <ProtectedRoute allowedRoles={['COMPANY_ADMIN', 'USER']}>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="materiality-assessment" element={<MaterialityAssessmentPage />} />
          <Route path="surveys" element={<SurveyDashboardPage />} />
          <Route path="surveys/all" element={<AllSurveysPage />} /> 
          <Route path="reports" element={<AllReportsPage />} />
          <Route path="surveys/:surveyId" element={<SurveyRepositoryPage />} /> 
          <Route path="create-survey/:surveyId" element={<CreateSurveyPage />} />
          <Route path="schedule-survey/:surveyId" element={<ScheduleSurveyPage />} />
          <Route path="data-extraction" element={<DataExtractionPage />} /> 
          <Route path="data-hub" element={<DataHubPage />} />
          <Route path="team" element={<TeamManagementPage />} />
          <Route path="settings" element={<AccountSettingsPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="carbon/*" element={<CarbonModule />} />
          
          {/* Note: I cleaned up the absolute paths to relative paths here so routing doesn't break */}
          <Route path="report/:id" element={<ReportFrameworkPage />} />
          <Route path="report/:id/gri" element={<GriIntroductionPage />} />
          <Route path="report/:id/:framework/setup" element={<ReportSetupPage />} />
          <Route path="report/:id/:framework/setup/info" element={<ReportInfoPage />} />
          <Route path="report/:id/:framework/setup/select-disclosures" element={<DisclosureSelectionPage />} />
          <Route path="report/:id/:framework/setup/data-entry" element={<DataEntryPage />} />
          <Route path="report/:id/design" element={<ReportDesignPage />} />
          <Route path="report/:id/content" element={<ReportContentPage />} />
          <Route path="report/:id/preview" element={<ReportPreviewPage />} />
          <Route path="report/:id/sasb" element={<SasbIntroductionPage />} />
        </Route>

        {/* --- 🔥 NEW: SUPER ADMIN ROUTES (Protected ONLY for SUPER_ADMIN) --- */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          
          {/* I am using placeholder divs here until you actually build these pages! */}
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="companies" element={<ManageCompaniesPage />} />
          <Route path="users" element={<ManageUsersPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="companies/:id" element={<CompanyDetailsPage />} />
          <Route path="billing" element={<AdminBillingPage />} />
          {/* 🔥 ADD THIS NEW LINE: Allows Admins to view the report! */}
          <Route path="report/:id/preview" element={<ReportPreviewPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
    </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;