const express = require('express');
const router = express.Router();
const internalController = require('../controllers/internalController');

// Machine-to-machine endpoints (Cloud Scheduler). Protected by CRON_SECRET, not user JWTs.
router.post('/trial-reminders', internalController.sendTrialReminders);

module.exports = router;
