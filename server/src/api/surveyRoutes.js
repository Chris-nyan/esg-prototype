const express = require('express');
const router = express.Router();
const surveyController = require('../controllers/surveyController');

//  1. IMPORT THE SECURITY GUARD
const { verifyToken } = require('../middleware/authMiddleware');
const { ownSurveyParam, ownRecipientParam } = require('../middleware/ownership');
const { chargeOnSuccess } = require('../services/credits');
const { requireActiveSubscription } = require('../middleware/subscriptionMiddleware');

// ==========================================
//  PUBLIC ROUTES (No login required)
// Stakeholders filling out surveys don't have accounts!
// ==========================================
router.get('/public/topics', surveyController.getAllTopics);
router.get('/public/:accessToken', surveyController.getPublicSurveyByToken);
router.post('/public/:accessToken/submit', surveyController.submitSurveyResponse);
router.get('/public/:accessToken/industry-topics', surveyController.getIndustryTopicsForSurvey);

// ==========================================
//  THE BRICK WALL (Login REQUIRED)
// Everything below this line will have req.user.companyId securely attached!
// ==========================================
router.use(verifyToken);
router.use(requireActiveSubscription); // read-only (GET only) without an active subscription
// Tenant isolation for every route with :surveyId / :recipientId.
router.param('surveyId', ownSurveyParam);
router.param('recipientId', ownRecipientParam);

// --- Admin Routes ---
router.post('/', surveyController.createSurveyFromTopics);
router.post('/get-ai-suggestions', chargeOnSuccess('aiRevision', 'AI revision: topic suggestions'), surveyController.getAiSuggestions);
router.get('/results/latest', surveyController.getLatestSurveyResults);
router.get('/', surveyController.getAllSurveys);

router.post('/:surveyId/stakeholders', surveyController.addStakeholders);
router.post('/:surveyId/launch', surveyController.launchSurvey);
router.get('/:surveyId', surveyController.getSurveyDetails);
router.patch('/:surveyId/rename', surveyController.renameSurvey);
router.post('/recipients/:recipientId/resend', surveyController.resendSurvey);
router.delete('/recipients/:recipientId', surveyController.deleteRecipient);

module.exports = router;