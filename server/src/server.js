require('dotenv').config();
const express = require('express');
const cors = require('cors');
const materialityRoutes = require('./api/materialityRoutes');
const authRoutes = require('./api/authRoutes');
const surveyRoutes = require('./api/surveyRoutes'); // Survey line
const extractionRoutes = require('./api/extractionRoutes'); // Extraction line
const dataHubRoutes = require('./api/dataHubRoutes'); // Data Hub line
const reportRoutes = require('./api/reportRoutes');
const teamRoutes = require('./api/teamRoutes');
// Import the new chat routes
const chatRoutes = require('./api/chatRoutes'); // Adjust path if needed
const adminRoutes = require('./api/adminRoutes');
const billingRoutes = require('./api/billingRoutes');
const companyRoutes = require('./api/companyRoutes');
const invitationRoutes = require('./api/invitationRoutes');
const internalRoutes = require('./api/internalRoutes');
const billingController = require('./controllers/billingController');


// THIS IS THE MOST IMPORTANT LINE THAT WAS MISSING
// It creates your application object.
const app = express();
app.set('trust proxy', 1); // Cloud Run sits behind Google's proxy: use the real client IP for rate limits

const PORT = process.env.PORT || 8080;

// --- Middlewares ---
// You must configure middlewares before defining routes
app.use(cors());
// Stripe webhook needs the raw request body for signature verification, so it must be registered BEFORE express.json()
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), billingController.handleWebhook);
app.use(express.json());


// --- Routes ---
// Now you can use the 'app' variable because it has been created
app.use('/api/materiality', materialityRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/surveys', surveyRoutes);
app.use('/api/extract', extractionRoutes);
app.use('/api/data-hub', dataHubRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/team', teamRoutes);
// Tell the app to use these routes under the /api prefix
app.use('/api', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/invitations', invitationRoutes);
app.use('/api/credits', require('./api/creditRoutes'));
app.use('/api/internal', internalRoutes);
app.use('/api/carbon', require('./modules/carbon')); // carbon footprint module (self-contained)



// --- Start Server ---
// app.listen(PORT, () => {
//   console.log(`Server running on http://localhost:${PORT}`);
// });
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});