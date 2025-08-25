const express = require('express');
const surveyController = require('../controllers/surveyController');
const authMiddleware = require('../middleware/authMiddleware');

const protectedRouter = express.Router();
protectedRouter.use(authMiddleware);

// All admin routes are now protected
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
protectedRouter.delete('/:surveyId', surveyController.deleteSurvey);

const publicRouter = express.Router();
// Public routes do not have the middleware
publicRouter.get('/public/topics', surveyController.getAllTopics);
publicRouter.get('/public/:accessToken', surveyController.getPublicSurveyByToken);
publicRouter.post('/public/:accessToken/submit', surveyController.submitSurveyResponse);
publicRouter.get('/public/:accessToken/industry-topics', surveyController.getIndustryTopicsForSurvey);

module.exports = {
    protectedRouter,
    publicRouter
};