const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  try {
    // Get token from the 'Authorization' header (e.g., "Bearer YOUR_TOKEN")
    const token = req.headers.authorization.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'Authentication failed!' });
    }
    
    // Verify the token
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);
    
    // Attach the user's ID to the request object for other functions to use
    req.userData = { userId: decodedToken.userId };
    
    next(); // Continue to the next function in the route
  } catch (error) {
    return res.status(401).json({ message: 'Authentication failed!' });
  }
};
