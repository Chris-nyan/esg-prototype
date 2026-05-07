const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
// 🔥 ADD THIS MISSING LINE 🔥
// const verifyToken = require('../middleware/authMiddleware'); 

// POST /api/auth/register
router.post('/register', authController.register);

// POST /api/auth/login
router.post('/login', authController.login);
// router.get('/company/usage', verifyToken, userController.getMyCompanyUsage);

router.put('/update-profile', authController.updateProfile);

module.exports = router;