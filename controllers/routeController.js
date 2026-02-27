// controllers/routeController.js
// ─────────────────────────────────────────────────────────────────
// CRUD operations for bus Routes (source → destination corridors).
// ─────────────────────────────────────────────────────────────────

const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { Route } = require('../models');

// ── GET /api/routes ───────────────────────────────────────────────
/**
 * List all active routes.
 * Optional query params: ?source=City&destination=City
 */
exports.getAllRoutes = async (req, res) => {
  try {
    const where = { isActive: true };

    // Support filtering by source/destination (case-insensitive partial match)
    if (req.query.source) {
      where.source = { [Op.like]: `%${req.query.source}%` };
    }
    if (req.query.destination) {
      where.destination = { [Op.like]: `%${req.query.destination}%` };
    }

    const routes = await Route.findAll({ where, order: [['source', 'ASC']] });
    res.json({ count: routes.length, routes });
  } catch (error) {
    console.error('Get routes error:', error);
    res.status(500).json({ message: 'Failed to retrieve routes.' });
  }
};

// ── GET /api/routes/:id ───────────────────────────────────────────
exports.getRouteById = async (req, res) => {
  try {
    const route = await Route.findByPk(req.params.id);
    if (!route) return res.status(404).json({ message: 'Route not found.' });
    res.json({ route });
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve route.' });
  }
};

// ── POST /api/routes  (admin only) ────────────────────────────────
/**
 * Create a new route.
 * Body: { source, destination, distanceKm?, estimatedDurationMin?, baseFare }
 */
exports.createRoute = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { source, destination, distanceKm, estimatedDurationMin, baseFare } = req.body;
    const route = await Route.create({ source, destination, distanceKm, estimatedDurationMin, baseFare });
    res.status(201).json({ message: 'Route created successfully.', route });
  } catch (error) {
    console.error('Create route error:', error);
    res.status(500).json({ message: 'Failed to create route.' });
  }
};

// ── PUT /api/routes/:id  (admin only) ─────────────────────────────
exports.updateRoute = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const route = await Route.findByPk(req.params.id);
    if (!route) return res.status(404).json({ message: 'Route not found.' });

    await route.update(req.body);
    res.json({ message: 'Route updated successfully.', route });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update route.' });
  }
};

// ── DELETE /api/routes/:id  (admin only) ──────────────────────────
exports.deleteRoute = async (req, res) => {
  try {
    const route = await Route.findByPk(req.params.id);
    if (!route) return res.status(404).json({ message: 'Route not found.' });

    await route.update({ isActive: false }); // soft delete
    res.json({ message: 'Route deactivated successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to deactivate route.' });
  }
};
