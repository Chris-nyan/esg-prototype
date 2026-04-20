const express = require("express");
const router = express.Router();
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

module.exports = router;