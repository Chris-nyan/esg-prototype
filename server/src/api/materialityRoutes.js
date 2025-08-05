const express = require('express');
const router = express.Router();
const {
  getIndustries,
  getTopics, // Import the new function
} = require('../controllers/materialityController');

// Route to get all industries
router.get('/industries', getIndustries);

// Route to get topics, now handles multiple industries and frameworks
router.get('/topics', getTopics);

module.exports = router;