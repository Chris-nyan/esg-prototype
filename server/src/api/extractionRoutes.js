const express = require('express');
const multer = require('multer');
const router = express.Router();
const extractionController = require('../controllers/extractionController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireActiveSubscription } = require('../middleware/subscriptionMiddleware');

// Configure multer for in-memory file storage
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// This route handles both text and file uploads
router.post('/', verifyToken, requireActiveSubscription, upload.single('document'), extractionController.extractData);

module.exports = router;
