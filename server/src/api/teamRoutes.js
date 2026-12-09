const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');
const invitationController = require('../controllers/invitationController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireActiveSubscription } = require('../middleware/subscriptionMiddleware');

// Email invitations (invitee sets their own password). Declared before '/:id' routes.
router.get('/invitations', verifyToken, invitationController.listInvitations);
router.post('/invitations', verifyToken, requireActiveSubscription, invitationController.createInvitation);
router.delete('/invitations/:id', verifyToken, invitationController.revokeInvitation);

router.get('/', verifyToken, teamController.getTeamMembers);
router.post('/', verifyToken, requireActiveSubscription, teamController.addTeamMember);

// 🔥 ADD THESE TWO ROUTES 🔥
router.put('/:id', verifyToken, requireActiveSubscription, teamController.updateTeamMember);
router.delete('/:id', verifyToken, requireActiveSubscription, teamController.deleteTeamMember);

module.exports = router;