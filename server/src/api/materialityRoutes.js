const express = require('express');
const router = express.Router();
const {
  getIndustries,
  getTopics,
  getAllMaterialityTopics, // Make sure to import it here
} = require('../controllers/materialityController');

// Route to get all industries
router.get('/industries', getIndustries);

// Route to get topics for specific industries
router.get('/topics', getTopics);

// Route to get all topics
router.get('/all-topics', getAllMaterialityTopics);

module.exports = router;
