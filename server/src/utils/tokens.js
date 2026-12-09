const crypto = require('crypto');

// Random URL-safe token for email links; only its SHA-256 hash is stored in the database.
const newToken = () => crypto.randomBytes(32).toString('base64url');
const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

module.exports = { newToken, hashToken };
