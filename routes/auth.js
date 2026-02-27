// routes/auth.js
// ─────────────────────────────────────────────────────────────────
// Authentication routes – public (no JWT required) except /profile.
// ─────────────────────────────────────────────────────────────────

const express  = require('express');
const { body } = require('express-validator');
const router   = express.Router();

const authController = require('../controllers/authController');
// FIX: Import protect from the middleware folder, not from './auth'
const { protect } = require('../middleware/auth');  // ← Changed this line

// Validation rules for register
const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required.'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
];

// Validation rules for login
const loginRules = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
];

// POST /api/auth/register
router.post('/register', registerRules, authController.register);

// POST /api/auth/login
router.post('/login', loginRules, authController.login);

// GET /api/auth/profile  (requires JWT)
router.get('/profile', protect, authController.getProfile);  // Now protect will be properly defined

module.exports = router;