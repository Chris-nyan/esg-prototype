const express = require('express');
const cors = require('cors');
const materialityRoutes = require('./api/materialityRoutes');
const authRoutes = require('./api/authRoutes');
const { protectedRouter, publicRouter } = require('./api/surveyRoutes');
const extractionRoutes = require('./api/extractionRoutes');
const dataHubRoutes = require('./api/dataHubRoutes');
const reportRoutes = require('./api/reportRoutes');
const authMiddleware = require('./middleware/authMiddleware');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// --- Public routes (no auth needed) ---
app.use('/api/auth', authRoutes); 
app.use('/api/surveys', publicRouter); 

// --- Protected routes (auth token required) ---
app.use('/api/materiality', authMiddleware, materialityRoutes);
app.use('/api/surveys', protectedRouter);
app.use('/api/extract', authMiddleware, extractionRoutes);
app.use('/api/data-hub', authMiddleware, dataHubRoutes);
app.use('/api/reports', authMiddleware, reportRoutes);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});