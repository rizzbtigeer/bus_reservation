// controllers/authController.js
// ─────────────────────────────────────────────────────────────────
// Handles user registration and login.
// Returns a signed JWT that the client must store and send with
// every subsequent protected request.
// ─────────────────────────────────────────────────────────────────

const jwt  = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { User } = require('../models');

/**
 * Generate a signed JWT for the given user id and role.
 * @param {number} id   - User primary key
 * @param {string} role - 'user' | 'admin'
 */
const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// ── POST /api/auth/register ───────────────────────────────────────
/**
 * Register a new user account.
 * Body: { name, email, password, phone? }
 */
exports.register = async (req, res) => {
  try {
    // Return validation errors collected by express-validator middleware
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password, phone } = req.body;

    // Guard: prevent duplicate emails
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered.' });
    }

    // Password is hashed automatically via the beforeCreate hook on the model
    const user = await User.create({ name, email, password, phone });

    const token = signToken(user.id, user.role);

    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration.' });
  }
};

// ── POST /api/auth/login ──────────────────────────────────────────
/**
 * Authenticate an existing user.
 * Body: { email, password }
 */
exports.login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Fetch user including password hash (excluded by default elsewhere)
    const user = await User.findOne({ where: { email } });

    if (!user || !(await user.comparePassword(password))) {
      // Generic message prevents user enumeration
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user.id, user.role);

    res.json({
      message: 'Login successful.',
      token,
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
};

// ── GET /api/auth/profile ─────────────────────────────────────────
/**
 * Return the authenticated user's profile (requires JWT).
 */
exports.getProfile = async (req, res) => {
  // req.user is populated by the protect middleware
  res.json({ user: req.user });
};
