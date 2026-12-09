const express = require('express');
const router = express.Router();
const dataHubController = require('../controllers/dataHubController');

// 🔥 IMPORT AND APPLY THE SECURITY GUARD
const { verifyToken } = require('../middleware/authMiddleware');
const { requireActiveSubscription } = require('../middleware/subscriptionMiddleware');
router.use(verifyToken);
router.use(requireActiveSubscription); // read-only (GET only) without an active subscription

// Route to get all saved metrics
router.get('/metrics', dataHubController.getMetrics);
// Route to save a new metric
router.post('/metrics', dataHubController.saveMetric);
// Route to update an existing metric
router.patch('/metrics/:metricId', dataHubController.updateMetric);
// Route to delete a metric
router.delete('/metrics/:metricId', dataHubController.deleteMetric);

module.exports = router;