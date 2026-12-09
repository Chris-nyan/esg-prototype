const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');
const { verifyToken } = require('../middleware/authMiddleware');

// NOTE: POST /api/billing/webhook is mounted separately in server.js (needs the raw body).

router.get('/plans', billingController.getPublicPlans); // public (pricing page)

router.use(verifyToken);

router.get('/status', billingController.getBillingStatus);
router.post('/checkout', billingController.createCheckoutSession);
router.post('/portal', billingController.createPortalSession);
router.post('/invoice-checkout', billingController.createInvoiceCheckout); // pay by invoice (PromptPay / card)
router.post('/cancel-pending', billingController.cancelPendingInvoice);

module.exports = router;
