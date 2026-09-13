const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

module.exports = function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // expects: "Bearer <token>"

  if (!token) return res.status(401).json({ error: 'No token provided.' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // adds { id, username } to the request
    next();
  } catch {
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }
};