const express = require("express");
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const reportController = require("../controllers/reportController");

//  1. IMPORT THE SECURITY GUARD
const { verifyToken } = require('../middleware/authMiddleware');
const { ownReportParam } = require('../middleware/ownership');
const { chargeOnSuccess } = require('../services/credits');
const { requireActiveSubscription } = require('../middleware/subscriptionMiddleware');

// ==========================================
//  PUBLIC ROUTES (No login required)
// Stakeholders clicking email links don't have accounts!
// ==========================================
router.get("/validate/:token", reportController.getReportByValidationAccess);
router.post("/validate/:token/submit", reportController.submitValidationByToken); // external reviewer (no login)
router.get("/collab/:token", reportController.getCollaborationDetails);
router.post("/collab/:token/respond", reportController.submitCollaborationResponse);

// ==========================================
// THE BRICK WALL (Login REQUIRED)
// Everything below this line will have req.user.companyId attached
// ==========================================
router.use(verifyToken);
router.use(requireActiveSubscription); // read-only (GET only) without an active subscription
// Tenant isolation: every '/:id...' route only works for reports of the caller's company.
router.param('id', ownReportParam);

// 1. STATIC & SPECIFIC ROUTES 
router.get("/", reportController.getAllReports);
router.post("/", reportController.createReport);
router.get("/upload-url", reportController.getUploadUrl);
router.get('/dashboard/summary', dashboardController.getDashboardSummary);

// 2. DYNAMIC ID ROUTES (Must go LAST)
router.get("/:id", reportController.getReportById);
router.delete("/:id", reportController.deleteReport);
router.patch("/:id/compliance", reportController.updateCompliance);
router.patch("/:id/design", reportController.updateReportDesign);
router.patch("/:id/content", reportController.updateReportContent);
router.get("/:id/full", reportController.getFullReport);
router.get("/:id/disclosures", reportController.getReportDisclosures);
router.post("/:id/responses", reportController.saveDisclosureResponse);
router.post("/:id/send-validation", reportController.sendReportForValidation);
router.post("/:id/submit-validation", reportController.submitReportValidation);
router.post("/:id/request-data", reportController.requestDataFromStakeholder);
router.post("/:id/evidence", reportController.addEvidence);
router.post("/:id/omissions", reportController.saveOmission);
router.post("/:id/generate-ai", chargeOnSuccess("aiRevision", "AI revision: report drafting"), reportController.generateAiAnswers);

module.exports = router;