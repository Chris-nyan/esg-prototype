const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);

router.get('/usage', companyController.getMyCompanyUsage);
router.get('/profile', companyController.getMyProfile);
router.patch('/profile', companyController.updateMyProfile);
router.post('/onboarding/complete', companyController.completeOnboarding);
router.get('/logo-upload-url', companyController.getMyLogoUploadUrl); // ?fileType=image/png
router.patch('/logo', companyController.updateMyLogo); // { logoUrl } or { logoUrl: null } to remove

module.exports = router;
