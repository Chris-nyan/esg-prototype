const express = require('express');
const cors = require('cors');
const materialityRoutes = require('./api/materialityRoutes');
const authRoutes = require('./api/authRoutes');
const { protectedRouter, publicRouter } = require('./api/surveyRoutes'); // Import both routers
const extractionRoutes = require('./api/extractionRoutes');
const dataHubRoutes = require('./api/dataHubRoutes');
const reportRoutes = require('./api/reportRoutes');
const authMiddleware = require('./middleware/authMiddleware'); // Make sure this path is correct

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// --- Public routes (no auth needed) ---
// Anyone can access the login/register routes
app.use('/api/auth', authRoutes); 
// Anyone with a link can access the public survey routes
app.use('/api/surveys', publicRouter); 

// --- Protected routes (auth token required) ---
// The authMiddleware will run before any of these routes are accessed
app.use('/api/materiality', authMiddleware, materialityRoutes);
app.use('/api/surveys', protectedRouter); // Use the protected survey router
app.use('/api/extract', authMiddleware, extractionRoutes);
app.use('/api/data-hub', authMiddleware, dataHubRoutes);
app.use('/api/reports', authMiddleware, reportRoutes);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
