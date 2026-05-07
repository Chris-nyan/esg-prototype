const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');
const { verifyToken } = require('../middleware/authMiddleware');

router.get('/', verifyToken, teamController.getTeamMembers);
router.post('/', verifyToken, teamController.addTeamMember);

// 🔥 ADD THESE TWO ROUTES 🔥
router.put('/:id', verifyToken, teamController.updateTeamMember);
router.delete('/:id', verifyToken, teamController.deleteTeamMember);

module.exports = router;