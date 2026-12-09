const express = require('express');
const router = express.Router();
const invitationController = require('../controllers/invitationController');
const { tokenLimiter } = require('../middleware/rateLimits');

// Public: the invite link carries the credential.
router.get('/:token', tokenLimiter(), invitationController.getInvitation);
router.post('/:token/accept', tokenLimiter(), invitationController.acceptInvitation);

module.exports = router;
