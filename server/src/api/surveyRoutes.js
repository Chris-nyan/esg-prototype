const express = require('express');
const router = express.Router();
const surveyController = require('../controllers/surveyController');

// --- Admin Routes ---
router.post('/', surveyController.createSurveyFromTopics);
router.post('/:surveyId/stakeholders', surveyController.addStakeholders);
router.post('/:surveyId/launch', surveyController.launchSurvey);
router.get('/results/latest', surveyController.getLatestSurveyResults);
router.get('/', surveyController.getAllSurveys);
router.get('/:surveyId', surveyController.getSurveyDetails); // Route to get details for one survey
router.patch('/:surveyId/rename', surveyController.renameSurvey); // New rename route
router.post('/recipients/:recipientId/resend', surveyController.resendSurvey); // New resend route
router.delete('/recipients/:recipientId', surveyController.deleteRecipient); // Delete a specific survey recipient
router.post('/get-ai-suggestions', surveyController.getAiSuggestions); // New route to get AI-generated suggestions based on survey data

// --- Public (Recipient) Routes ---
router.get('/public/topics', surveyController.getAllTopics);
router.get('/public/:accessToken', surveyController.getPublicSurveyByToken);
router.post('/public/:accessToken/submit', surveyController.submitSurveyResponse);
router.get('/public/:accessToken/industry-topics', surveyController.getIndustryTopicsForSurvey);

module.exports = router;