const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const { loginLimiter, signupLimiter, emailSendLimiter, tokenLimiter } = require('../middleware/rateLimits');

// NOTE: the old public POST /register (which accepted any role, incl. SUPER_ADMIN) was removed.
// Accounts come from: self-serve /signup, RecyGlo admins (/api/admin/companies), or team invites.

router.post('/signup', signupLimiter(), authController.signup);
router.post('/verify-email', tokenLimiter(), authController.verifyEmail);
router.post('/resend-verification', emailSendLimiter(), authController.resendVerification);
router.post('/forgot-password', emailSendLimiter(), authController.forgotPassword);
router.post('/reset-password', tokenLimiter(), authController.resetPassword);
router.post('/login', loginLimiter(), authController.login);

router.put('/update-profile', verifyToken, authController.updateProfile);

module.exports = router;
