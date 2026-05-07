const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const reportController = require('../controllers/reportController'); // Your existing controller
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);

// 🚨 THIS MUST GO AT THE VERY TOP (Before any /:id routes) 🚨
router.get('/dashboard/summary', dashboardController.getDashboardSummary);

// --- ALL YOUR OTHER ROUTES GO BELOW ---
router.post('/', reportController.createReport);
router.get('/:id/full', reportController.getFullReport); // This was eating your dashboard route!
router.get('/:id', reportController.getReportById);
// ...