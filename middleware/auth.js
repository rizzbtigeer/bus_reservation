// middleware/auth.js
// ─────────────────────────────────────────────────────────────────
// JWT authentication + role-based access control middleware.
//
// Usage in routes:
//   router.get('/profile',        protect,              userController.getProfile);
//   router.post('/buses',         protect, adminOnly,   busController.create);
// ─────────────────────────────────────────────────────────────────

const jwt  = require('jsonwebtoken');
const { User } = require('../models');

/**
 * protect – verifies the JWT sent in the Authorization header.
 * On success it attaches req.user (the full User row) for downstream use.
 * Sends 401 on missing/invalid/expired token.
 */
const protect = async (req, res, next) => {
  try {
    // Token must be sent as:  Authorization: Bearer <token>
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided. Access denied.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch fresh user data (catches disabled/deleted accounts)
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] }, // never expose the hash
    });

    if (!user) {
      return res.status(401).json({ message: 'User no longer exists.' });
    }

    req.user = user; // attach to request for use in controllers
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token has expired. Please login again.' });
    }
    return res.status(401).json({ message: 'Invalid token.' });
  }
};

/**
 * adminOnly – must be used AFTER protect.
 * Rejects non-admin users with 403 Forbidden.
 */
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admins only.' });
  }
  next();
};

module.exports = { protect, adminOnly };
