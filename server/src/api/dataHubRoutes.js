const express = require('express');
const router = express.Router();
const dataHubController = require('../controllers/datahubController');

// Route to get all saved metrics
router.get('/metrics', dataHubController.getMetrics);

// Route to save a new metric
router.post('/metrics', dataHubController.saveMetric);

// Route to update an existing metric
router.patch('/metrics/:metricId', dataHubController.updateMetric);

// --- THIS IS THE NEW ROUTE ---
// Route to delete a metric
router.delete('/metrics/:metricId', dataHubController.deleteMetric);

module.exports = router;
