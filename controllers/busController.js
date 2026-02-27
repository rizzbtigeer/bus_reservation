// controllers/busController.js
// ─────────────────────────────────────────────────────────────────
// CRUD operations for the Bus fleet.
// All write operations (create, update, delete) are admin-only
// and enforced at the route level via the adminOnly middleware.
// ─────────────────────────────────────────────────────────────────

const { validationResult } = require('express-validator');
const { Bus } = require('../models');

// ── GET /api/buses ────────────────────────────────────────────────
/**
 * List all buses. Admins see inactive buses too.
 */
exports.getAllBuses = async (req, res) => {
  try {
    const where = req.user?.role === 'admin' ? {} : { isActive: true };
    const buses = await Bus.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json({ count: buses.length, buses });
  } catch (error) {
    console.error('Get buses error:', error);
    res.status(500).json({ message: 'Failed to retrieve buses.' });
  }
};

// ── GET /api/buses/:id ────────────────────────────────────────────
exports.getBusById = async (req, res) => {
  try {
    const bus = await Bus.findByPk(req.params.id);
    if (!bus) return res.status(404).json({ message: 'Bus not found.' });
    res.json({ bus });
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve bus.' });
  }
};

// ── POST /api/buses  (admin only) ─────────────────────────────────
/**
 * Add a new bus to the fleet.
 * Body: { busNumber, name, busType, totalSeats, amenities? }
 */
exports.createBus = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { busNumber, name, busType, totalSeats, amenities } = req.body;

    // Ensure bus number is unique
    const exists = await Bus.findOne({ where: { busNumber } });
    if (exists) return res.status(409).json({ message: 'Bus number already exists.' });

    const bus = await Bus.create({ busNumber, name, busType, totalSeats, amenities });
    res.status(201).json({ message: 'Bus created successfully.', bus });
  } catch (error) {
    console.error('Create bus error:', error);
    res.status(500).json({ message: 'Failed to create bus.' });
  }
};

// ── PUT /api/buses/:id  (admin only) ─────────────────────────────
exports.updateBus = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const bus = await Bus.findByPk(req.params.id);
    if (!bus) return res.status(404).json({ message: 'Bus not found.' });

    await bus.update(req.body);
    res.json({ message: 'Bus updated successfully.', bus });
  } catch (error) {
    console.error('Update bus error:', error);
    res.status(500).json({ message: 'Failed to update bus.' });
  }
};

// ── DELETE /api/buses/:id  (admin only) ──────────────────────────
/**
 * Soft-delete: sets isActive = false rather than removing the row.
 * This preserves historical booking records that reference the bus.
 */
exports.deleteBus = async (req, res) => {
  try {
    const bus = await Bus.findByPk(req.params.id);
    if (!bus) return res.status(404).json({ message: 'Bus not found.' });

    await bus.update({ isActive: false });
    res.json({ message: 'Bus deactivated successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to deactivate bus.' });
  }
};
