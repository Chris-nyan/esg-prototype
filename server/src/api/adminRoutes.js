// src/routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const billingController = require('../controllers/billingController');
const companyController = require('../controllers/companyController');
const adminBillingController = require('../controllers/adminBillingController');
const { isSuperAdmin } = require('../middleware/authMiddleware');

// Apply the isSuperAdmin middleware to ALL routes in this file
router.use(isSuperAdmin);

router.get('/dashboard', adminController.getDashboardStats);
router.get('/billing/overview', adminBillingController.getBillingOverview);
router.get('/companies', adminController.getCompanies);
router.get('/users', adminController.getUsers);

// Add this under your existing router.get('/companies'...)
router.post('/companies', adminController.createCompany);

// 🔥 ADD THESE TWO NEW LINES:
router.put('/companies/:id', adminController.updateCompany);
router.delete('/companies/:id', adminController.deleteCompany);
// Add this right next to your PUT and DELETE routes!
router.get('/companies/:id', adminController.getCompanyDetails);
router.get('/companies/:id/logo-upload-url', companyController.getCompanyLogoUploadUrl);
router.patch('/companies/:id/logo', companyController.updateCompanyLogo);
router.post('/companies/:id/invoice-subscription', billingController.createInvoicedSubscription); // Stripe: invoice-billed subscription

module.exports = router;