const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireActiveSubscription } = require('../middleware/subscriptionMiddleware');

router.get('/', verifyToken, teamController.getTeamMembers);
router.post('/', verifyToken, requireActiveSubscription, teamController.addTeamMember);

// 🔥 ADD THESE TWO ROUTES 🔥
router.put('/:id', verifyToken, requireActiveSubscription, teamController.updateTeamMember);
router.delete('/:id', verifyToken, requireActiveSubscription, teamController.deleteTeamMember);

module.exports = router;