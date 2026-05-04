const express = require('express');
const router = express.Router();

// NOTE: Depending on your folder structure, you might need '../controllers/chatController' 
// if your routes folder and controllers folder are next to each other.
const chatController = require('../controllers/chatController');

// Define the route
router.post('/chat', chatController.handleChat);

module.exports = router;