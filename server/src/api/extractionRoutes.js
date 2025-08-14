const express = require('express');
const multer = require('multer');
const router = express.Router();
const extractionController = require('../controllers/extractionController');

// Configure multer for in-memory file storage
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// This route handles both text and file uploads
router.post('/', upload.single('document'), extractionController.extractData);

module.exports = router;
