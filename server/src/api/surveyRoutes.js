const express = require('express');
const surveyController = require('../controllers/surveyController');
const authMiddleware = require('../middleware/authMiddleware');

// --- 1. Create a router for PROTECTED admin routes ---
const protectedRouter = express.Router();

// Apply the authentication middleware to all routes in this router
protectedRouter.use(authMiddleware);

// All these routes will now require a valid token
protectedRouter.post('/', surveyController.createSurveyFromTopics);
protectedRouter.post('/:surveyId/stakeholders', surveyController.addStakeholders);
protectedRouter.post('/:surveyId/launch', surveyController.launchSurvey);
protectedRouter.get('/results/latest', surveyController.getLatestSurveyResults);
protectedRouter.get('/results/:surveyId', surveyController.getSurveyResultsById);
protectedRouter.get('/', surveyController.getAllSurveys);
protectedRouter.get('/:surveyId', surveyController.getSurveyDetails);
protectedRouter.patch('/:surveyId/rename', surveyController.renameSurvey);
protectedRouter.post('/recipients/:recipientId/resend', surveyController.resendSurvey);
protectedRouter.delete('/recipients/:recipientId', surveyController.deleteRecipient);


// --- 2. Create a separate router for PUBLIC routes ---
const publicRouter = express.Router();

// These routes do NOT have the authentication middleware and are open to anyone
publicRouter.get('/public/topics', surveyController.getAllTopics);
publicRouter.get('/public/:accessToken', surveyController.getPublicSurveyByToken);
publicRouter.post('/public/:accessToken/submit', surveyController.submitSurveyResponse);
publicRouter.get('/public/:accessToken/industry-topics', surveyController.getIndustryTopicsForSurvey);


// --- 3. Export both routers ---
module.exports = {
    protectedRouter,
    publicRouter
};
