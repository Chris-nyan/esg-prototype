const express = require("express");
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const reportController = require("../controllers/reportController");

// ==========================================
// 1. STATIC & SPECIFIC ROUTES (Must go FIRST)
// ==========================================

// Get all reports for the library
router.get("/", reportController.getAllReports);

// Create a new report
router.post("/", reportController.createReport);

// Get GCP Upload URL
router.get("/upload-url", reportController.getUploadUrl);

// Public validation access (Must be above /:id)
router.get("/validate/:token", reportController.getReportByValidationAccess);

// NEW: Collaboration Public Access
router.get("/collab/:token", reportController.getCollaborationDetails);
router.post("/collab/:token/respond", reportController.submitCollaborationResponse);

router.get('/dashboard/summary', dashboardController.getDashboardSummary); // This is the new dashboard summary route, 

// ==========================================
// 2. DYNAMIC ID ROUTES (Must go LAST)
// ==========================================

// Basic Report CRUD
router.get("/:id", reportController.getReportById);
router.delete("/:id", reportController.deleteReport);

// Report Configuration & Design
router.patch("/:id/compliance", reportController.updateCompliance);
router.patch("/:id/design", reportController.updateReportDesign);
router.patch("/:id/content", reportController.updateReportContent);

// Report Data & Disclosures
router.get("/:id/full", reportController.getFullReport);
router.get("/:id/disclosures", reportController.getReportDisclosures);
router.post("/:id/responses", reportController.saveDisclosureResponse);

// Validation Workflow
router.post("/:id/send-validation", reportController.sendReportForValidation);
router.post("/:id/submit-validation", reportController.submitReportValidation);

// NEW: Request Data from Colleague
router.post("/:id/request-data", reportController.requestDataFromStakeholder);

// Add evidence to a specific disclosure response
router.post("/:id/evidence", reportController.addEvidence);

// Add this to your dynamic ID routes section
router.post("/:id/omissions", reportController.saveOmission);

// In reportRoutes.js
router.post("/:id/generate-ai", reportController.generateAiAnswers);

module.exports = router;