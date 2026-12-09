const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');
const { verifyToken } = require('../middleware/authMiddleware');

// NOTE: POST /api/billing/webhook is mounted separately in server.js (needs the raw body).

router.use(verifyToken);

router.get('/status', billingController.getBillingStatus);
router.post('/checkout', billingController.createCheckoutSession);
router.post('/portal', billingController.createPortalSession);

module.exports = router;
