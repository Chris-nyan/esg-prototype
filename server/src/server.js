const express = require('express');
const cors = require('cors');
const materialityRoutes = require('./api/materialityRoutes');
const authRoutes = require('./api/authRoutes');
const surveyRoutes = require('./api/surveyRoutes'); // Survey line

// THIS IS THE MOST IMPORTANT LINE THAT WAS MISSING
// It creates your application object.
const app = express();

const PORT = process.env.PORT || 3001;

// --- Middlewares ---
// You must configure middlewares before defining routes
app.use(cors());
app.use(express.json());

// --- Routes ---
// Now you can use the 'app' variable because it has been created
app.use('/api/materiality', materialityRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/surveys', surveyRoutes);



// --- Start Server ---
// app.listen(PORT, () => {
//   console.log(`Server running on http://localhost:${PORT}`);
// });
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});